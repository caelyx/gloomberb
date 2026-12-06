import type { LoadedSeriesDefinition } from "gloomberb/time-series";
import { refreshNotice } from "../shared/cache-status";
import { loadAbsSeries } from "./client";
import { ABS_SERIES } from "./model";
import { chartPoints } from "./view";

const PUBLISHER = "Australian Bureau of Statistics";

/** Words the catalogue search matches beyond the name. */
const TAGS: Record<string, readonly string[]> = {
  cpi: ["inflation", "consumer prices", "headline"],
  "cpi-trimmed-mean": ["inflation", "core inflation", "underlying"],
  "cpi-weighted-median": ["inflation", "core inflation", "underlying"],
  unemployment: ["jobless", "labour force"],
  participation: ["labour force"],
  "employment-change": ["jobs", "labour force", "payrolls"],
  wpi: ["wages", "wage growth"],
  "gdp-qoq": ["growth", "economy"],
  "gdp-yoy": ["growth", "economy"],
};

/**
 * Every ABS indicator in the data catalogue and the chart composer, as
 * `CAP:au-abs:<id>` (`CAP:au-abs:cpi`). Quarters sit at their last month, as
 * the pane plots them.
 */
export const ABS_CATALOG_SERIES: readonly LoadedSeriesDefinition[] = ABS_SERIES.map((def) => ({
  id: `au-abs:${def.id}`,
  name: def.label,
  unit: def.unit === "%" ? "%" : "thousand jobs",
  frequency: def.frequency,
  group: "Australia",
  tags: ["australia", "abs", def.group.toLowerCase(), ...(TAGS[def.id] ?? [])],
  description: `${def.label}, from the ABS ${def.flow.split(",")[1]} dataset (key ${def.key}).`,
  publisher: PUBLISHER,
  url: "https://www.abs.gov.au/statistics",
  load: async ({ signal }) => {
    const loaded = await loadAbsSeries(def, { signal });
    const [warning] = refreshNotice(loaded);
    return {
      points: chartPoints(loaded.data),
      ...(warning ? { warning } : {}),
      attribution: { source: `ABS ${def.flow.split(",")[1]} ${def.key}`, publisher: PUBLISHER },
    };
  },
}));
