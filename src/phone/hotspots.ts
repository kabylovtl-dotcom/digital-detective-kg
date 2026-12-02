import type { Case } from "../engine/types";
/** Текст «горячей точки» для блокнота: "evidenceId#hs" → textKey */
export function hotspotTextKey(c: Case, full: string): string {
  const [ev, hs] = full.split("#");
  if (ev.startsWith("chat:")) return hs;
  const e = c.evidence.find((x) => x.id === ev);
  const b = e?.blocks?.find((x) => x.hs === hs);
  if (b) return b.textKey;
  for (const n of c.nodes) for (const m of n.messages ?? []) {
    if (m.ev !== ev) continue;
    if (m.senderHs === hs) return c.characters.find((x) => x.id === m.from)?.nameKey ?? hs;
    if (m.hs === hs && m.textKey) return m.textKey;
    const p = m.parts?.find((x) => x.hs === hs);
    if (p) return p.textKey;
  }
  return hs;
}
