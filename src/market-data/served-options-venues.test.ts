import { afterEach, describe, expect, test } from "bun:test";
import { createTestTicker } from "../test-support/ticker";
import { resolveOptionsTarget, optionsListingAbroad, optionsTabOffer } from "../utils/options";
import { optionsListingCoverageTitle } from "./options-alternatives";
import { registerServedOptionsVenues, servesOptionsVenue } from "./served-options-venues";

const disposers: Array<() => void> = [];
afterEach(() => { for (const dispose of disposers.splice(0)) dispose(); });

describe("options venues a provider serves abroad", () => {
  test("ASX listings are refused until a provider declares ASX, and again once it goes", () => {
    const target = resolveOptionsTarget(createTestTicker("BHP", "BHP Group", { exchange: "ASX" }));
    expect(optionsListingAbroad(target)).toBe("ASX");
    expect(optionsTabOffer(target, { abroad: false, answer: "unknown" })).toBe(false);
    expect(optionsListingCoverageTitle("BHP:ASX")).toContain("not served");

    const dispose = registerServedOptionsVenues(["ASX"]);
    expect(optionsListingAbroad(target)).toBeNull();
    expect(optionsTabOffer(target, { abroad: false, answer: "unknown" })).toBe(true);
    expect(optionsListingCoverageTitle("BHP:ASX")).toBeNull();
    expect(optionsListingCoverageTitle("BHP", "ASX")).toBeNull();
    // Other venues abroad stay refused.
    expect(optionsListingCoverageTitle("0700:HKEX")).toContain("not served");

    dispose();
    expect(optionsListingAbroad(target)).toBe("ASX");
  });

  test("a disabled provider serves nothing, and venue codes are compared canonically", () => {
    let enabled = false;
    disposers.push(registerServedOptionsVenues(["XASX"], () => enabled));
    expect(servesOptionsVenue("ASX")).toBe(false);
    enabled = true;
    expect(servesOptionsVenue("ASX")).toBe(true);
    expect(servesOptionsVenue(null)).toBe(false);
  });
});
