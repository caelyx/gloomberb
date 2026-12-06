import { describe, expect, test } from "bun:test";
import type { AsxAnnouncement } from "../announcements/model";
import { isResultsDateNotice, parseResultsDate } from "./model";

const released = (iso: string) => Date.parse(`${iso}T01:00:00Z`);
const notice = (over: Partial<AsxAnnouncement>): AsxAnnouncement => ({
  id: "x", code: "REA", companyName: null, documentKey: "k", releasedAt: released("2026-10-30"), headline: "",
  priceSensitive: false, category: "other", types: ["Notification of Results/Reporting Date"], pages: 1, size: null, documentUrl: null, ...over,
});

// Openings of notices lodged in October 2026, as the PDF extract reads them.
describe("parseResultsDate: the first date after the notice's own day", () => {
  test("day month year, after a letterhead dated the day of lodgement", () => {
    expect(parseResultsDate("For personal use only ASX Announcement 30 October 2026 Notice of release of Q1 FY27 results to the market REA Group Ltd (ASX:REA) advises that it will announce its results for the quarter ended 30 September 2026 on Thursday, 5 November 2026.", released("2026-10-30")))
      .toBe("2026-11-05");
    expect(parseResultsDate("14 October 2026 Tower Full Year 2026 Results Date Tower Limited (NZX/ASX: TWR) will release its results for the full year ended 30 September 2026 on Thursday 26 November 2026.", released("2026-10-14")))
      .toBe("2026-11-26");
  });

  test("capitals, and a period end before the lodgement is passed over", () => {
    expect(parseResultsDate("22 OCTOBER 2026 SEPTEMBER QUARTERLY RESULTS CONFERENCE CALL Ramelius Resources Limited (ASX: RMS) will lodge its September Quarterly Results with the ASX pre-market open on Monday, 26 October 2026.", released("2026-10-22")))
      .toBe("2026-10-26");
  });

  test("month day, year as US filers write it", () => {
    expect(parseResultsDate("NOTICE OF 1H FY27 RESULTS DATE AND BRIEFING OCTOBER 29, 2026 Catapult Sports Ltd (ASX:CAT) advises that its financial results for the half-year ended September 30, 2026, will be released on Tuesday, November 17, 2026.", released("2026-10-29")))
      .toBe("2026-11-17");
  });

  test("an ordinal without a year takes the next such day", () => {
    expect(parseResultsDate("Press Release October 22nd, 2026 James Hardie Announces Timing of Second Quarter FY27 Earnings Release ... after the market closes in the United States on Thursday, November 5th and before the market opens in Australia on Friday, November 6th.", released("2026-10-22")))
      .toBe("2026-11-05");
    expect(parseResultsDate("Half year results will be released on 5 February.", released("2026-12-10"))).toBe("2027-02-05");
  });

  test("a financial calendar gives its first date", () => {
    expect(parseResultsDate("ASX Announcement 2027 Financial Calendar 28 October 2026 Bendigo and Adelaide Bank Limited (ASX:BEN) confirms the 2027 Financial Calendar as set out below. 15 February 2027 Half year results and interim dividend announcement 24 February 2027 Ex-dividend date", released("2026-10-28")))
      .toBe("2027-02-15");
  });

  test("nothing when no later date is given, or only one implausibly far off", () => {
    expect(parseResultsDate("Quarterly webinar details to follow. 30 October 2026", released("2026-10-30"))).toBeNull();
    expect(parseResultsDate("The 2028 annual general meeting will be held on 1 November 2028.", released("2026-10-30"))).toBeNull();
    expect(parseResultsDate("On 31 February 2027 we will report.", released("2026-10-30"))).toBeNull();
  });
});

describe("isResultsDateNotice", () => {
  test("ASX's own type label decides, alongside others", () => {
    expect(isResultsDateNotice(notice({}))).toBe(true);
    expect(isResultsDateNotice(notice({ types: ["Notification of Results/Reporting Date", "Web Cast"] }))).toBe(true);
    expect(isResultsDateNotice(notice({ types: ["Full Year Accounts"] }))).toBe(false);
    expect(isResultsDateNotice(notice({ types: [], headline: "Results date" }))).toBe(false);
  });
});
