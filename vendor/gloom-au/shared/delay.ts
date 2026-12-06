import { delayedFooterSegment, type PaneFooterSegment } from "gloomberb/components";

/** How late Gloomberb's ASX quotes are. */
export const ASX_QUOTE_DELAY = "15m";

/** The footer's delayed clock for a pane drawn from ASX quotes, in the form every delayed pane uses. */
export function asxDelayedSegment(id: string): PaneFooterSegment {
  return delayedFooterSegment({ id, detail: `ASX prices ${ASX_QUOTE_DELAY} delayed`, delay: ASX_QUOTE_DELAY, quoteStatus: true });
}
