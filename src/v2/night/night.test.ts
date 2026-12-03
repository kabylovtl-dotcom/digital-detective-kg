import { describe, expect, it } from "vitest";
import fs from "node:fs";
import ruNight from "../../content/v2/night.ru.json";
import ky from "../../i18n/lang/ky.json";
import en from "../../i18n/lang/en.json";
import { warmthOf } from "./fx";

const css = (p: string) => fs.readFileSync(new URL(p, import.meta.url), "utf8");
const reduceBlock = (src: string) => src.slice(src.indexOf("@media (prefers-reduced-motion: reduce)"));

describe("ночная дизайн-система", () => {
  it("prefers-reduced-motion выключает зерно, дыхание и все анимации под .night", () => {
    const b = reduceBlock(css("../../styles/night.css"));
    expect(b.length).toBeGreaterThan(0);
    expect(b).toMatch(/\.n-grain\s*\{\s*animation:\s*none/);
    expect(b).toMatch(/\.n-breath::before\s*\{\s*animation:\s*none/);
    expect(b).toMatch(/\.night \*[^{]*\{[^}]*animation-duration:\s*1ms/);
    expect(b).toMatch(/transition-duration:\s*1ms/);
  });
  it("тёплый свет — только от Тимура: 0..1", () => {
    expect(warmthOf(0)).toBe(0); expect(warmthOf(3)).toBe(0.5); expect(warmthOf(6)).toBe(1); expect(warmthOf(40)).toBe(1); expect(warmthOf(-1)).toBe(0);
  });
  it("«Мне тяжело» переведено на 3 языка и ведёт к номеру помощи", () => {
    for (const d of [ruNight, ky, en] as Record<string, string>[]) {
      for (const k of Object.keys(ruNight)) expect(d[k], k).toBeTruthy();
      expect(d["pause.help"]).toContain("HELPLINE_PLACEHOLDER");
    }
  });
  it("ночная тема не задевает v1: все правила под .night", () => {
    for (const f of ["../../phone/night-phone.css"]) {
      const sels = css(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/@media[^{]*\{/g, "").match(/[^{}]+(?=\{)/g) ?? [];
      for (const s of sels) for (const one of s.split(",")) if (one.trim() && !one.trim().startsWith("@")) expect(one.trim(), one).toMatch(/^\.night\b/);
    }
  });
});
