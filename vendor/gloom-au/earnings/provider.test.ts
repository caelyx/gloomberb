import { describe, expect, test } from "bun:test";
import type { AsxAnnouncement } from "../announcements/model";
import { createAsxResultsDatesProvider } from "./provider";

const NOW = Date.parse("2026-10-31T01:00:00Z");
const item = (over: Partial<AsxAnnouncement>): AsxAnnouncement => ({
  id: over.documentKey ?? "x", code: "REA", companyName: "REA Group Ltd", documentKey: "k1", releasedAt: Date.parse("2026-10-30T01:00:00Z"),
  headline: "Notice of release of Q1 FY27 results to the market", priceSensitive: false, category: "other",
  types: ["Notification of Results/Reporting Date"], pages: 1, size: null, documentUrl: null, ...over,
});
const TEXT: Record<string, string> = {
  k1: "30 October 2026 REA Group Ltd (ASX:REA) advises that it will announce its results on Thursday, 5 November 2026.",
  k2: "1 October 2026 Results webcast on Monday, 20 October 2026.",
  k3: "30 October 2026 Webinar details to follow.",
};

function harness(notices: Record<string, AsxAnnouncement[] | Error>) {
  const asked: string[] = [];
  const read: string[] = [];
  const provider = createAsxResultsDatesProvider({
    loadNotices: async (code) => {
      asked.push(code);
      const found = notices[code];
      if (found instanceof Error) throw found;
      return found ?? [];
    },
    loadText: async (notice) => {
      read.push(notice.documentKey!);
      return TEXT[notice.documentKey!] ?? "";
    },
    now: () => NOW,
  });
  return { provider, asked, read };
}

describe("ASX results dates as an earnings calendar", () => {
  test("answers each ASX listing as asked, once per code, with the date the company gave", async () => {
    const { provider, asked } = harness({ REA: [item({})] });
    const events = await provider.getEarningsCalendar!(["REA.AX", "rea:xasx", "AAPL", "BHP"]);
    expect(asked).toEqual(["REA"]);
    expect(events.map((event) => event.symbol)).toEqual(["REA.AX", "rea:xasx"]);
    const [event] = events;
    expect(event!.earningsDate.toISOString()).toBe("2026-11-05T00:00:00.000Z");
    expect(event!.dateStatus).toBe("confirmed");
    expect(event!.isDateEstimate).toBe(false);
    expect(event!.name).toBe("REA Group Ltd");
    expect(event!).toMatchObject({ epsEstimate: null, epsActual: null, revenueEstimate: null, revenueActual: null, surprise: null, timing: "" });
  });

  test("a bare code or another venue's listing is not asked about at all", async () => {
    const { provider, asked } = harness({});
    expect(await provider.getEarningsCalendar!(["CSL", "AAPL:NASDAQ", "BHP.L"])).toEqual([]);
    expect(asked).toEqual([]);
  });

  test("only notices, newest first, and only a date still to come", async () => {
    const { provider, read } = harness({
      REA: [
        item({ documentKey: "k0", types: ["Full Year Accounts"] }),
        item({ documentKey: "k3" }),
        item({ documentKey: "k2", releasedAt: Date.parse("2026-10-01T01:00:00Z") }),
      ],
    });
    expect(await provider.getEarningsCalendar!(["REA.AX"])).toEqual([]);
    expect(read).toEqual(["k3", "k2"]);
  });

  test("a company it cannot read is left to the other sources, without failing", async () => {
    const { provider } = harness({ REA: new Error("ASX is down"), CAT: [item({ code: "CAT" })] });
    const events = await provider.getEarningsCalendar!(["REA.AX", "CAT.AX"]);
    expect(events.map((event) => event.symbol)).toEqual(["CAT.AX"]);
  });

  test("answers nothing on every other route, so the router moves on", async () => {
    const { provider } = harness({});
    expect(await provider.canProvide!("REA.AX")).toBe(false);
    expect(await provider.getQuote("REA.AX")).toBeNull();
    expect(await provider.search("REA")).toEqual([]);
    expect((await provider.getTickerFinancials("REA.AX")).quoteMetadata?.symbol).toBe("");
  });
});
