import { describe, expect, it } from "vitest";
import { FLAP_MAX, leverToThrottle, stepFlaps } from "@/game/controls";

describe("flaps", () => {
  it("têm 4 fases e não passam dos limites", () => {
    expect(FLAP_MAX).toBe(4);
    let f = 0;
    const seen = [];
    for (let i = 0; i < 6; i++) {
      f = stepFlaps(f, 1);
      seen.push(f);
    }
    expect(seen).toEqual([1, 2, 3, 4, 4, 4]);
    expect(stepFlaps(0, -1)).toBe(0);
    expect(stepFlaps(4, -1)).toBe(3);
  });
});

describe("alavanca de aceleração", () => {
  it("em cima dá potência máxima, em baixo ralenti", () => {
    expect(leverToThrottle(115, 100, 230, 30)).toBe(1);
    expect(leverToThrottle(315, 100, 230, 30)).toBe(0);
    expect(leverToThrottle(215, 100, 230, 30)).toBeCloseTo(0.5);
    expect(leverToThrottle(0, 100, 230, 30)).toBe(1);
    expect(leverToThrottle(999, 100, 230, 30)).toBe(0);
  });
});
