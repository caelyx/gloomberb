import { expect, test } from "bun:test";
import type { TickerRecord } from "gloomberb/types/ticker";
import { asxCodeForTicker, asxCodeFromSymbol, asxTickerKey } from "./asx";

const saved = (ticker: string, exchange: string) => ({ metadata: { ticker, exchange } }) as unknown as TickerRecord;

// Gloom moves a held `BHP.AX` onto its listing's row, `BHP:XASX`, so the plugin opens that row too.
test("an ASX code opens the listing's own key", () => {
  expect(asxTickerKey("BHP")).toBe("BHP:XASX");
});

test("every form of an ASX key reads as its code", () => {
  expect(asxCodeFromSymbol(asxTickerKey("BHP"))).toBe("BHP");
  expect(asxCodeFromSymbol("BHP:XASX")).toBe("BHP");
  expect(asxCodeFromSymbol("BHP:ASX")).toBe("BHP");
  expect(asxCodeFromSymbol("BHP.AX")).toBe("BHP");
  expect(asxCodeFromSymbol("BHP", "ASX")).toBe("BHP");
  expect(asxCodeFromSymbol("BHP")).toBeNull();
  expect(asxCodeFromSymbol("AAPL:NASDAQ")).toBeNull();
});

test("a ticker saved under the migrated key reads as its code", () => {
  expect(asxCodeForTicker(saved("BHP:XASX", "ASX"))).toBe("BHP");
  expect(asxCodeForTicker(saved("BHP.AX", "ASX"))).toBe("BHP");
  expect(asxCodeForTicker(saved("S32", "JSE"))).toBeNull();
});
