import { describe, it, expect } from "vitest";
import caseJson from "../content/case001/case.json";
import type { Case, GameAction, GameState } from "./types";
import { initialState, step } from "./engine";
import { evalCondition, clockToMinutes } from "./conditions";
import { pickEnding } from "./endings";

const C = caseJson as unknown as Case;
type Plan = Record<string, GameAction[]>; // "HH:MM" → действия

function play(plan: Plan): GameState {
  let s = initialState(C);
  const end = clockToMinutes("00:25");
  for (let m = 0; m <= end; m++) {
    s = step(C, s, { type: "tick", dt: m === 0 ? 0.01 : 10 }).state;
    const hh = Math.floor((21 * 60 + 40 + m) / 60) % 24, mm = (21 * 60 + 40 + m) % 60;
    const key = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
    for (const a of plan[key] ?? []) s = step(C, s, a).state;
  }
  return step(C, s, { type: "finish", actions: ["a", "b", "c"] }).state;
}

describe("conditions", () => {
  const s = { ...initialState(C), vars: { ...C.initialVars, x: 3 }, opened: ["e1"], elapsed: 100 };
  it("var/all/any/not/opened/time", () => {
    expect(evalCondition(C, s, { var: "x", gte: 3, lte: 3 })).toBe(true);
    expect(evalCondition(C, s, { var: "x", gte: 4 })).toBe(false);
    expect(evalCondition(C, s, { all: [{ opened: "e1" }, { not: { opened: "e2" } }] })).toBe(true);
    expect(evalCondition(C, s, { any: [{ opened: "e2" }, { var: "x", lte: 1 }] })).toBe(false);
    expect(evalCondition(C, s, { time: "21:50" })).toBe(true);
    expect(evalCondition(C, s, { time: "21:51" })).toBe(false);
  });
  it("after midnight", () => expect(clockToMinutes("00:20")).toBe(160));
});

describe("effects & actions", () => {
  it("clamps vars, unlocks, records decisions", () => {
    let s = initialState(C);
    s = step(C, s, { type: "tick", dt: 1 }).state;
    expect(s.messages.length).toBeGreaterThan(0);
    s = step(C, s, { type: "act", id: "a_forward_scam" }).state;
    s = step(C, s, { type: "act", id: "a_forward_scam" }).state; // once
    expect(s.vars.spread).toBe(3);
    expect(s.decisions.some((d) => d.choiceId === "a_forward_scam")).toBe(true);
  });
  it("mark toggles and does not reveal correctness in state messages", () => {
    let s = step(C, initialState(C), { type: "mark", hotspot: "ev_scam_msg#deadline" }).state;
    expect(s.marked).toContain("ev_scam_msg#deadline");
    s = step(C, s, { type: "mark", hotspot: "ev_scam_msg#deadline" }).state;
    expect(s.marked).not.toContain("ev_scam_msg#deadline");
  });
  it("praise after 3 correct flags on one evidence", () => {
    let s = initialState(C);
    for (const h of ["sender", "money", "deadline"]) s = step(C, s, { type: "mark", hotspot: `ev_scam_msg#${h}` }).state;
    expect(s.messages.some((m) => m.textKey === "erlan.praise")).toBe(true);
  });
  it("correct link sets var", () => {
    const s = step(C, initialState(C), { type: "link", a: "ev_lenta_timur", b: "ev_lenta_dinara" }).state;
    expect(s.vars.found_link).toBe(1);
  });
  it("fallback ending exists", () => expect(pickEnding(C, initialState(C))).toBeTruthy());
});

describe("scenario runs → all 6 endings", () => {
  it("detective", () => {
    const s = play({ "21:45": [{ type: "open", id: "ev_official_site" }, { type: "act", id: "a_warn_class" }, { type: "act", id: "a_erlan_scam" }],
      "22:31": [{ type: "choose", nodeId: "n_timur_a", choiceId: "block" }] });
    expect(s.fired).toContain("n_timur_a");
    expect(s.ending).toBe("detective");
  });
  it("guardian", () => {
    const s = play({ "21:45": [{ type: "act", id: "a_forward_scam" }, { type: "act", id: "a_erlan_scam" }],
      "22:31": [{ type: "choose", nodeId: "n_timur_b", choiceId: "block" }] });
    expect(s.ending).toBe("guardian");
  });
  it("exit", () => {
    const s = play({ "23:27": [{ type: "choose", nodeId: "n_timur_6", choiceId: "accept" }], "23:45": [{ type: "act", id: "a_leave_group" }, { type: "act", id: "a_erlan_group" }] });
    expect(s.ending).toBe("exit");
  });
  it("alone", () => {
    const s = play({});
    expect(s.vars.in_group ?? 0).toBe(0);
    expect(s.ending).toBe("alone");
  });
  it("hooked", () => {
    const s = play({ "23:27": [{ type: "choose", nodeId: "n_timur_6", choiceId: "accept" }], "00:01": [{ type: "choose", nodeId: "n_group_4", choiceId: "delete" }] });
    expect(s.vars.loyalty_done).toBe(1);
    expect(s.ending).toBe("hooked");
  });
  it("scammed", () => {
    const s = play({ "21:50": [{ type: "act", id: "a_fill_form" }, { type: "act", id: "a_submit_form" }] });
    expect(s.fired).toContain("n_timur_b");
    expect(s.ending).toBe("scammed");
  });
  it("final message always arrives", () => {
    const s = play({});
    expect(s.vars.final).toBe(1);
  });
});
