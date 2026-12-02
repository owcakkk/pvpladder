import { describe, expect, it } from "vitest";
import { isChristmasThemeActive } from "@/lib/seasonal";

describe("Christmas theme schedule", () => {
  it("is active during December 2026", () => {
    expect(isChristmasThemeActive(new Date("2026-12-02T16:19:00Z"))).toBe(true);
    expect(isChristmasThemeActive(new Date("2026-12-25T12:00:00Z"))).toBe(true);
    expect(isChristmasThemeActive(new Date("2026-12-31T23:59:59Z"))).toBe(true);
  });

  it("turns off automatically on January 1, 2027", () => {
    expect(isChristmasThemeActive(new Date("2027-01-01T00:00:00Z"))).toBe(false);
    expect(isChristmasThemeActive(new Date("2027-01-02T12:00:00Z"))).toBe(false);
  });
});