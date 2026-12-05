import { expect, test } from "bun:test";
import type { PricePoint } from "../../../../types/financials";
import { resolveDatedReturns } from "../../../../portfolio/return-metrics";
import { publishedWeekClose, qualifySharpeCadence } from "./sharpe-cadence";

function qualify(dates: string[], exchange: string) {
  const history = dates.map((date, index): PricePoint => ({ date: new Date(date), close: 100 + index }));
  return qualifySharpeCadence(resolveDatedReturns(history).returns, [{ symbol: "CONTROL", exchange, history }]);
}

test("venues with published closures qualify their sessions across their own holidays", () => {
  // ASX Easter 2026: Good Friday 3 April and Easter Monday 6 April are closed.
  expect(qualify(["2026-04-01", "2026-04-02", "2026-04-07"], "ASX").supported).toBe(true);
  expect(qualify(["2026-04-02", "2026-04-03"], "XASX").issue?.kind).toBe("closed-session");
  expect(qualify(["2026-03-31", "2026-04-02"], "ASX").issue?.kind).toBe("missing-session");
  expect(qualify(["2023-06-01", "2023-06-02"], "ASX").issue?.kind).toBe("unsupported-year");
  expect(qualify(["2026-06-01", "2026-06-02"], "JPX").supported).toBe(true);
  // A Good Friday week closes on Thursday on the venue's own calendar.
  expect(publishedWeekClose("2026-04-03", "ASX")).toBe("2026-04-02");
  expect(publishedWeekClose("2023-04-07", "ASX")).toBeNull();
  // A Sunday-to-Thursday venue's closures do not fit a Monday-to-Friday week.
  expect(qualify(["2026-10-11", "2026-10-12"], "EGX").issue?.kind).toBe("unsupported-venue");
  expect(publishedWeekClose("2026-10-16", "EGX")).toBeNull();
});
