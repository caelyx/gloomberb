import { describe, expect, test } from "bun:test";
import { asxCodeArgError, asxCodeFromArg } from "./arg-error";

describe("asxCodeFromArg", () => {
  test("reads a typed code, an .AX symbol or a picked listing's key as its ASX code", () => {
    expect(asxCodeFromArg("bhp")).toBe("BHP");
    expect(asxCodeFromArg("BHP.AX")).toBe("BHP");
    expect(asxCodeFromArg("BHP:XASX")).toBe("BHP");
    // The listing picker may choose another venue for an ASX code (VAS lists Vienna's first).
    expect(asxCodeFromArg("VAS:XWBO")).toBe("VAS");
  });

  test("is null for what no ASX code can be", () => {
    expect(asxCodeFromArg("VOD.L")).toBeNull();
    expect(asxCodeFromArg("BRK.B")).toBeNull();
    expect(asxCodeFromArg("^AXJO")).toBeNull();
    expect(asxCodeFromArg("EURUSD=X")).toBeNull();
    expect(asxCodeFromArg("TOOLONGCODE")).toBeNull();
  });
});

describe("asxCodeArgError", () => {
  test("lets an ASX code through, and no argument at all", () => {
    expect(asxCodeArgError("ASXA", "BHP")).toBeNull();
    expect(asxCodeArgError("ASXA", "  ")).toBeNull();
  });

  test("says why a symbol that is not an ASX code opens nothing", () => {
    expect(asxCodeArgError("ASXA", "VOD.L")).toEqual({
      message: "VOD.L is not an ASX code",
      detail: "ASXA takes an ASX code such as BHP or BHP.AX.",
    });
  });
});
