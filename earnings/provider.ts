import type { AssetDataProvider, EarningsEvent } from "gloomberb/types/data-provider";
import { loadExtract, loadFeedPage } from "../announcements/company-feed";
import type { AsxAnnouncement } from "../announcements/model";
import { NOT_THIS_SOURCE } from "../options/provider";
import { asxCodeFromSymbol } from "../shared/asx";
import { sydneyToday } from "../shared/time";
import { isResultsDateNotice, parseResultsDate } from "./model";

export interface ResultsDatesDeps {
  /** A company's latest announcements, newest first. */
  loadNotices(code: string): Promise<AsxAnnouncement[]>;
  /** The opening text of an announcement's PDF. */
  loadText(item: AsxAnnouncement): Promise<string>;
  now?: () => number;
}

/** Companies read at once: each is a feed page and, for a notice, one PDF. */
const CONCURRENCY = 4;

/** The date the company's newest notice gives, if it is still to come. */
async function upcomingResultsDate(code: string, deps: ResultsDatesDeps, today: string): Promise<{ date: string; name: string } | null> {
  for (const item of await deps.loadNotices(code)) {
    if (!isResultsDateNotice(item)) continue;
    const date = parseResultsDate(await deps.loadText(item), item.releasedAt);
    if (date && date >= today) return { date, name: item.companyName ?? code };
  }
  return null;
}

function resultsEvent(symbol: string, name: string, date: string): EarningsEvent {
  return {
    symbol,
    name,
    earningsDate: new Date(`${date}T00:00:00.000Z`),
    earningsCallDate: null,
    // The company set the date itself.
    isDateEstimate: false,
    dateStatus: "confirmed",
    epsEstimate: null,
    epsActual: null,
    revenueEstimate: null,
    revenueActual: null,
    surprise: null,
    timing: "",
  };
}

/**
 * ASX results dates for the host's earnings calendar (ERN, `gloom earnings`,
 * ALRT's earnings alerts), from the companies' own notices of their results
 * dates. The router takes the first source's answer for each symbol, and Gloom
 * Cloud answers ASX listings with the last report date rather than the next,
 * so this ranks ahead of it. It answers only an ASX listing with an upcoming
 * notified date; every other symbol, and every other route, it answers with
 * nothing, so the router moves on to Gloom Cloud.
 */
export function createAsxResultsDatesProvider(deps: ResultsDatesDeps): AssetDataProvider {
  return {
    id: "au-markets-asx-results-dates",
    name: "ASX Results Dates",
    // Gloom Cloud's market source ranks at 10 (its news capability's priority).
    priority: 5,
    canProvide: () => false,
    async getTickerFinancials() { return NOT_THIS_SOURCE; },
    async getQuote() { return null as never; },
    async getQuoteMetadata() { return null; },
    async getExchangeRate() { return null as never; },
    async search() { return []; },
    async getArticleSummary() { return null; },
    async getPriceHistory() { return []; },
    async getEarningsCalendar(symbols) {
      const byCode = new Map<string, string[]>();
      for (const symbol of symbols) {
        const code = asxCodeFromSymbol(symbol);
        if (code) byCode.set(code, [...byCode.get(code) ?? [], symbol]);
      }
      const today = sydneyToday(deps.now?.() ?? Date.now());
      const codes = [...byCode.keys()];
      const events: EarningsEvent[] = [];
      for (let index = 0; index < codes.length; index += CONCURRENCY) {
        await Promise.all(codes.slice(index, index + CONCURRENCY).map(async (code) => {
          // A company that cannot be read now is left to the other sources.
          const found = await upcomingResultsDate(code, deps, today).catch(() => null);
          if (found) events.push(...byCode.get(code)!.map((symbol) => resultsEvent(symbol, found.name, found.date)));
        }));
      }
      return events.sort((left, right) => symbols.indexOf(left.symbol) - symbols.indexOf(right.symbol));
    },
  };
}

export const asxResultsDatesProvider = createAsxResultsDatesProvider({
  loadNotices: async (code) => (await loadFeedPage(code, 0)).data.items,
  loadText: async (item) => (await loadExtract(item)).data.text,
});
