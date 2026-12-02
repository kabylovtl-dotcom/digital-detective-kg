import { it, expect } from "vitest";
import { TESTS, score } from "./score";
it("scores discrimination and safe answers", () => {
  const a = [7, 6, 1, 6, 7, 6, 1, 6, 7, 6, 1, 6, 1, 1];
  const r = score(TESTS.pre, a)!;
  expect(r.discr).toBe(6); expect(r.conf).toBe(6); expect(r.safe).toBe(100);
  expect(score(TESTS.pre, [1, 2])).toBeNull();
});
