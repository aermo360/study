/** Zmienne użytkownika w kontenerze: gdzie są używane i zmiana nazwy razem z odwołaniami {{…}}. */
import { refsIn } from "./defs";
import type { Container, ParamValue, Variable } from "./model";

const paramTexts = (p: ParamValue): string[] => (typeof p === "string" ? [p] : Array.isArray(p) ? p.flatMap((r) => [r.name, r.value]) : []);
const variableTexts = (v: Variable): string[] => [v.input ?? "", v.urlSource ?? "", v.lookupDefault ?? "", ...(v.rows ?? []).flatMap((r) => [r.in, r.out])];

/** Nazwy tagów, reguł i innych zmiennych, które używają zmiennej `name`. */
export function variableUsers(c: Container, name: string): string[] {
  const uses = (texts: string[]) => texts.flatMap(refsIn).includes(name);
  return [
    ...c.tags.filter((t) => uses(Object.values(t.params).flatMap(paramTexts))),
    ...c.triggers.filter((t) => t.conditions.some((x) => x.variable === name)),
    ...c.variables.filter((v) => v.name !== name && uses(variableTexts(v))),
  ].map((x) => x.name);
}

/** Zapis zmiennej. Nowa nazwa trafia też do tagów, warunków reguł i innych zmiennych (tabele, adresy URL), jak w GTM. */
export function saveVariable(c: Container, v: Variable): Container {
  const old = c.variables.find((x) => x.id === v.id);
  const variables = old ? c.variables.map((x) => (x.id === v.id ? v : x)) : [...c.variables, v];
  if (!old || old.name === v.name) return { ...c, variables };
  const text = (s: string) => s.replace(/\{\{([^{}]+)\}\}/g, (ref, n: string) => (n.trim() === old.name ? `{{${v.name}}}` : ref));
  const param = (p: ParamValue): ParamValue => (typeof p === "string" ? text(p) : Array.isArray(p) ? p.map((r) => ({ name: text(r.name), value: text(r.value) })) : p);
  const opt = (s: string | undefined) => (s === undefined ? s : text(s));
  return {
    ...c,
    tags: c.tags.map((t) => ({ ...t, params: Object.fromEntries(Object.entries(t.params).map(([k, p]) => [k, param(p)])) })),
    triggers: c.triggers.map((t) => ({ ...t, conditions: t.conditions.map((x) => (x.variable === old.name ? { ...x, variable: v.name } : x)) })),
    variables: variables.map((x) => ({
      ...x,
      input: opt(x.input),
      urlSource: opt(x.urlSource),
      lookupDefault: opt(x.lookupDefault),
      rows: x.rows?.map((r) => ({ in: text(r.in), out: text(r.out) })),
    })),
  };
}
