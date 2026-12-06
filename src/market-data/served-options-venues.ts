import { canonicalExchange } from "../utils/exchanges";

interface ServedOptionsVenues {
  readonly venues: readonly string[];
  readonly isEnabled: () => boolean;
}

/**
 * The venues abroad whose option chains an asset-data provider says it serves
 * (`AssetDataProvider.optionsVenues`, such as a plugin's ASX chains). The
 * options views and `gloom options` ask the router for those listings' chains
 * instead of refusing them as listings Gloom serves no options on.
 */
const served = new Set<ServedOptionsVenues>();

/** Records a provider's `optionsVenues` while `isEnabled` holds (its plugin and source are on). Returns the disposer. */
export function registerServedOptionsVenues(venues: readonly string[] | undefined, isEnabled: () => boolean = () => true): () => void {
  if (!venues?.length) return () => {};
  const entry: ServedOptionsVenues = { venues: venues.map((venue) => canonicalExchange(venue)), isEnabled };
  served.add(entry);
  return () => { served.delete(entry); };
}

/** Whether an enabled provider serves chains on listings of `venue` (a venue code, e.g. ASX). */
export function servesOptionsVenue(venue: string | null | undefined): boolean {
  if (!venue || served.size === 0) return false;
  const wanted = canonicalExchange(venue);
  for (const entry of served) {
    if (entry.venues.includes(wanted) && entry.isEnabled()) return true;
  }
  return false;
}
