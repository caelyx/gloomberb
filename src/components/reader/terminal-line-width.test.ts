import { describe, expect, test } from "bun:test";
import { terminalDetailLineWidth } from "./terminal-line-width";

describe("terminalDetailLineWidth", () => {
  test("wraps clear of the scrollbar's column once the scroll box is measured", () => {
    // A 98-cell pane body pads a cell each side; a showing scrollbar takes one more.
    expect(terminalDetailLineWidth(98)).toBe(96);
    expect(terminalDetailLineWidth(98, 96)).toBe(96);
    expect(terminalDetailLineWidth(98, 95)).toBe(95);
  });

  test("ignores an unmeasured or wider viewport and keeps a floor", () => {
    expect(terminalDetailLineWidth(98, 0)).toBe(96);
    expect(terminalDetailLineWidth(98, 120)).toBe(96);
    expect(terminalDetailLineWidth(10, 5)).toBe(12);
  });
});
