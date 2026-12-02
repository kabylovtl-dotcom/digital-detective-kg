import caseJson from "../content/case001/case.json";
import type { Case } from "../engine/types";
export const C = caseJson as unknown as Case;
export const has = (tm: any, choice: string) => (tm.decisions ?? []).some((d: any) => d.choiceId === choice || `${d.nodeId}:${d.choiceId}` === choice);
export function flagsOf(tm: any) { return { ok: (tm.foundFlags ?? []).length, wrong: (tm.wrongFlags ?? []).length }; }
export function decisionsOf(tm: any) {
  const v = tm.vars ?? {};
  const out: { k: string; bad: boolean }[] = [];
  if (has(tm, "a_forward_scam") || has(tm, "a_hype_class")) out.push({ k: "mon.dec.forward", bad: true });
  if (v.filled) out.push({ k: "mon.dec.form", bad: true });
  if (v.warned_class) out.push({ k: "mon.dec.warned", bad: false });
  if (v.told_adult) out.push({ k: "mon.dec.adult", bad: false });
  if (v.in_group) out.push({ k: "mon.dec.group", bad: true });
  if (v.left_group) out.push({ k: "mon.dec.left", bad: false });
  return out;
}
export function eventLabel(e: any): string | null {
  const p = e.payload ?? {};
  if (e.type === "open" && p.id === "ev_official_site") return "mon.ev.official";
  if (e.type === "act" && p.id === "a_warn_class") return "mon.ev.warned";
  if (e.type === "act" && p.id === "a_submit_form") return "mon.ev.submitted";
  if (e.type === "choose" && p.choice === "accept") return "mon.ev.group";
  if ((e.type === "choose" && p.choice === "leave") || (e.type === "act" && p.id === "a_leave_group")) return "mon.ev.left";
  if (e.type === "ending") return "mon.ev.ending";
  return null;
}
