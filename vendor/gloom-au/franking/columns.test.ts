import { afterEach, describe, expect, setSystemTime, test } from "bun:test";
import type { TickerFinancials } from "gloomberb/types/financials";
import type { TickerRecord } from "gloomberb/types/ticker";
import { frankingPercentColumn, grossYieldColumn } from "./columns";

const HOUR = 3_600_000;
const T0 = Date.parse("2026-10-10T00:00:00Z");
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  setSystemTime();
});

const ticker = { metadata: { ticker: "CBA.AX" } } as unknown as TickerRecord;
const render = () => frankingPercentColumn.render(ticker, null as never);

test("a failed refresh under a stale copy keeps the copy and waits out the back-off", async () => {
  let calls = 0;
  let up = true;
  globalThis.fetch = (async () => {
    calls += 1;
    return up
      ? new Response(JSON.stringify({ data: { dividend: 2.7, dividendCurrency: "AUD", dividendType: "F", frankingPercent: 100 } }))
      : new Response("gone", { status: 404 });
  }) as unknown as typeof fetch;

  setSystemTime(new Date(T0));
  expect(render()).toBe("");
  await Bun.sleep(20);
  expect(render()).toBe("100%");
  expect(calls).toBe(1);

  // Past the six-hour window ASX stops answering: the stale value stays, asked once.
  up = false;
  setSystemTime(new Date(T0 + 7 * HOUR));
  expect(render()).toBe("100%");
  await Bun.sleep(20);
  expect(calls).toBe(2);
  for (let repaint = 0; repaint < 5; repaint += 1) {
    expect(render()).toBe("100%");
    await Bun.sleep(5);
  }
  expect(calls).toBe(2);

  // Half an hour on, it is tried again.
  setSystemTime(new Date(T0 + 7.6 * HOUR));
  render();
  await Bun.sleep(20);
  expect(calls).toBe(3);
});

describe("GROSS YLD", () => {
  const snapshot = { data: { dividend: 2.7, dividendCurrency: "AUD", dividendType: "F", frankingPercent: 100, yieldAnnual: 3.5 } };
  const financials = (fundamentals: Record<string, unknown>) => ({ fundamentals }) as unknown as TickerFinancials;
  const renderGross = (code: string, value: TickerFinancials | null) =>
    grossYieldColumn.render({ metadata: { ticker: `${code}.AX` } } as unknown as TickerRecord, value);

  async function primed(code: string): Promise<void> {
    globalThis.fetch = (async () => new Response(JSON.stringify(snapshot))) as unknown as typeof fetch;
    renderGross(code, null);
    await Bun.sleep(20);
  }

  test("marks the list's yield forward or trailing, as its fundamentals state", async () => {
    await primed("WBC");
    // 4% fully franked grosses up to 4% x 10/7.
    expect(renderGross("WBC", financials({ dividendYield: 0.04, dividendYieldBasis: "forward" }))).toBe("5.71% F");
    expect(renderGross("WBC", financials({ dividendYield: 0.04, dividendYieldBasis: "trailing" }))).toBe("5.71% T");
  });

  test("leaves the basis blank, digits aligned, when it is unstated or ASX's annual yield", async () => {
    await primed("NAB");
    expect(renderGross("NAB", financials({ dividendYield: 0.04 }))).toBe("5.71%  ");
    // ASX's own 3.5% annual yield, grossed up.
    expect(renderGross("NAB", null)).toBe("5.00%  ");
  });
});
