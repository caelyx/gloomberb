import { describe, expect, test } from "bun:test";
import { asxDelayedSegment } from "./delay";

describe("asxDelayedSegment", () => {
  test("is the house delayed clock: 15 minutes, as a quote status", () => {
    const segment = asxDelayedSegment("quotes");
    expect(segment).toMatchObject({ id: "quotes", icon: "clock", label: "ASX prices 15m delayed", quoteStatus: true });
    expect(segment.parts).toHaveLength(1);
    expect(segment.parts[0]!.text.endsWith("15m")).toBe(true);
    expect(segment.parts[0]!.tone).toBe("warning");
  });
});
