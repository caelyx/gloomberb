import { RESULTS_DATE_TYPE } from "../alerts/match";
import type { AsxAnnouncement } from "../announcements/model";
import { sydneyToday } from "../shared/time";

/**
 * A company's notice of its results date ("Notification of Results/Reporting
 * Date"), by ASX's own type label. Such notices are optional under the listing
 * rules, and ASX publishes no reporting calendar, so these are the only firm
 * dates there are.
 */
export function isResultsDateNotice(item: AsxAnnouncement): boolean {
  return item.types.some((type) => RESULTS_DATE_TYPE.test(type.trim()));
}

const MONTH_NAMES = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const DAY = "(\\d{1,2})(?!\\d)(?:st|nd|rd|th)?";
const YEAR = "(?:,?\\s+(\\d{4})(?!\\d))?";
/** `5 November 2026`, `26 OCTOBER 2026`, `6th November`. */
const DAY_MONTH = new RegExp(`\\b${DAY}\\s+${MONTH}\\b\\.?${YEAR}`, "gi");
/** `November 17, 2026`, `November 5th`, as US filers write them. */
const MONTH_DAY = new RegExp(`\\b${MONTH}\\.?\\s+${DAY}\\b${YEAR}`, "gi");

/** A results date further off than this is a misreading (an AGM next year), not the next report. */
const HORIZON_DAYS = 200;
const DAY_MS = 86_400_000;

function isoDay(year: number, month: number, day: number): string | null {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.toISOString().slice(0, 10);
}

/**
 * The date a results notice gives: the first date in its text after the day
 * it was lodged (Sydney). That passes over the letterhead's date and the
 * period-end dates before it, and on a financial calendar it is the next
 * entry. A date without a year is the next such day. Null when the text
 * names no later date within about six months.
 */
export function parseResultsDate(text: string, releasedAt: number): string | null {
  const lodged = sydneyToday(releasedAt);
  const lodgedYear = Number(lodged.slice(0, 4));
  const latest = new Date(Date.parse(`${lodged}T00:00:00Z`) + HORIZON_DAYS * DAY_MS).toISOString().slice(0, 10);
  const found: Array<{ index: number; day: number; month: number; year: number | null }> = [];
  for (const match of text.matchAll(DAY_MONTH)) {
    found.push({ index: match.index!, day: Number(match[1]), month: MONTH_NAMES.indexOf(match[2]!.slice(0, 3).toLowerCase()) + 1, year: match[3] ? Number(match[3]) : null });
  }
  for (const match of text.matchAll(MONTH_DAY)) {
    found.push({ index: match.index!, day: Number(match[2]), month: MONTH_NAMES.indexOf(match[1]!.slice(0, 3).toLowerCase()) + 1, year: match[3] ? Number(match[3]) : null });
  }
  found.sort((left, right) => left.index - right.index);
  for (const { day, month, year } of found) {
    let date = isoDay(year ?? lodgedYear, month, day);
    if (date && year == null && date <= lodged) date = isoDay(lodgedYear + 1, month, day);
    if (date && date > lodged && date <= latest) return date;
  }
  return null;
}
