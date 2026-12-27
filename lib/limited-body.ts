/** Czyta treść żądania najwyżej do `max` bajtów. null = za duża (także gdy nagłówek Content-Length kłamie albo go nie ma). */
export async function readLimited(req: Request, max: number): Promise<Uint8Array<ArrayBuffer> | null> {
  if (Number(req.headers.get("content-length") ?? 0) > max) return null;
  const reader = req.body?.getReader();
  if (!reader) return new Uint8Array(0);
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel().catch(() => {});
      return null;
    }
    parts.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.byteLength;
  }
  return out;
}

/** Formularz z limitem rozmiaru. */
export async function limitedForm(req: Request, max: number): Promise<FormData | "too-large"> {
  const body = await readLimited(req, max);
  if (!body) return "too-large";
  return new Response(body, { headers: { "content-type": req.headers.get("content-type") ?? "" } }).formData();
}
