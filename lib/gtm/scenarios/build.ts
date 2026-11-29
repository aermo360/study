/** Skróty do budowania kontenerów w scenariuszach (wzorce i zepsute kontenery startowe). */
import { defaultParams } from "../defs";
import {
  DEFAULT_BUILT_INS,
  type BuiltIn,
  type Condition,
  type ConsentType,
  type Container,
  type FiringOption,
  type GtmDoc,
  type Op,
  type ParamValue,
  type SiteCode,
  type Tag,
  type TagType,
  type Trigger,
  type UrlComponent,
  type UtmLink,
  type Variable,
} from "../model";

export function cond(variable: string, op: Op, value: string): Condition {
  return { variable, op, value };
}

export const trig = {
  allPages: (id = "t-all", name = "Wszystkie strony"): Trigger => ({ id, name, type: "pageview", fireOn: "all", conditions: [] }),
  pages: (id: string, name: string, conditions: Condition[]): Trigger => ({ id, name, type: "pageview", fireOn: "some", conditions }),
  domReady: (id: string, name: string, conditions: Condition[] = []): Trigger => ({ id, name, type: "domReady", fireOn: conditions.length ? "some" : "all", conditions }),
  custom: (id: string, name: string, eventName: string, conditions: Condition[] = [], regex = false): Trigger => ({
    id,
    name,
    type: "customEvent",
    fireOn: conditions.length ? "some" : "all",
    conditions,
    eventName,
    eventRegex: regex,
  }),
  clickAll: (id: string, name: string, conditions: Condition[] = []): Trigger => ({ id, name, type: "clickAll", fireOn: conditions.length ? "some" : "all", conditions }),
  clickLinks: (id: string, name: string, conditions: Condition[] = []): Trigger => ({ id, name, type: "clickLinks", fireOn: conditions.length ? "some" : "all", conditions }),
  form: (id: string, name: string, conditions: Condition[] = []): Trigger => ({ id, name, type: "formSubmit", fireOn: conditions.length ? "some" : "all", conditions }),
  scroll: (id: string, name: string, percents: number[]): Trigger => ({ id, name, type: "scrollDepth", fireOn: "all", conditions: [], scrollPercents: percents }),
};

type TagOpts = { blocking?: string[]; firingOption?: FiringOption; consent?: ConsentType[] | "none"; paused?: boolean };

export function tag(id: string, name: string, type: TagType, params: Record<string, ParamValue>, firing: string[], o: TagOpts = {}): Tag {
  return {
    id,
    name,
    type,
    params: { ...defaultParams(type), ...params },
    firing,
    blocking: o.blocking ?? [],
    firingOption: o.firingOption ?? "oncePerEvent",
    consent: o.consent === "none" ? { mode: "none", types: [] } : o.consent ? { mode: "require", types: o.consent } : { mode: "notSet", types: [] },
    paused: o.paused ?? false,
  };
}

export function rows(...pairs: [string, string][]) {
  return pairs.map(([name, value]) => ({ name, value }));
}

export const v = {
  constant: (id: string, name: string, value: string): Variable => ({ id, name, type: "constant", value }),
  dlv: (id: string, name: string, dlvName: string, defaultValue?: string): Variable => ({ id, name, type: "dlv", dlvName, dlvVersion: 2, defaultValue }),
  url: (id: string, name: string, urlComponent: UrlComponent, queryKey?: string, urlSource?: string): Variable => ({ id, name, type: "url", urlComponent, queryKey, urlSource }),
  lookup: (id: string, name: string, input: string, rowsIn: [string, string][], lookupDefault?: string): Variable => ({
    id,
    name,
    type: "lookup",
    input,
    rows: rowsIn.map(([a, b]) => ({ in: a, out: b })),
    lookupDefault,
  }),
};

export function container(publicId: string, name: string, parts: { tags?: Tag[]; triggers?: Trigger[]; variables?: Variable[]; builtIns?: BuiltIn[] }): Container {
  return {
    publicId,
    name,
    tags: parts.tags ?? [],
    triggers: parts.triggers ?? [],
    variables: parts.variables ?? [],
    builtIns: [...new Set([...DEFAULT_BUILT_INS, ...(parts.builtIns ?? [])])],
    folders: [],
  };
}

export function doc(c: Container, utm: UtmLink[] = [], site?: SiteCode): GtmDoc {
  return site ? { container: c, utm, site } : { container: c, utm };
}

/** Głęboka kopia (scenariusze budują wzorce na bazie innych). */
export function clone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}
