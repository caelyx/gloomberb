import type { LoadedSeriesDefinition } from "gloomberb/time-series";
import { refreshNotice } from "../shared/cache-status";
import { loadRbaTable } from "./client";
import { RBA_SERIES, type RbaSeriesDef } from "./model";

const PUBLISHER = "Reserve Bank of Australia";
const TABLES_URL = "https://www.rba.gov.au/statistics/tables/";

/** Words the catalogue search matches beyond the name, such as what people call the series. */
const TAGS: Record<string, readonly string[]> = {
  FIRMMCRTD: ["cash rate", "policy rate", "official cash rate"],
  FIRMMCRID: ["cash rate", "overnight rate", "interbank"],
  FIRMMBAB30D: ["bank bill", "bbsw 1m"],
  FIRMMBAB90D: ["bank bill", "bbsw 3m"],
  FIRMMBAB180D: ["bank bill", "bbsw 6m"],
  FCMYGBAG2D: ["acgb", "bond yield", "2y"],
  FCMYGBAG3D: ["acgb", "bond yield", "3y"],
  FCMYGBAG5D: ["acgb", "bond yield", "5y"],
  FCMYGBAG10D: ["acgb", "bond yield", "10y"],
  FCMYGBAGID: ["inflation-linked", "real yield"],
  FXRUSD: ["aussie", "audusd"],
  FXRTWI: ["twi", "aud index"],
  FXREUR: ["audeur"],
  FXRJY: ["audjpy"],
  FXRCR: ["audcny", "yuan"],
  FXRUKPS: ["audgbp"],
  FXRNZD: ["audnzd"],
};

/** `%` for rates, `index` for the TWI, and an exchange rate in the other currency per AUD (AUD/USD is USD). */
function unit(def: RbaSeriesDef): string {
  return def.kind === "rate" ? "%" : def.kind === "index" ? "index" : def.label.slice(4);
}

/**
 * Every RBA series in the data catalogue and the chart composer, as
 * `CAP:au-rba:<RBA series id>` (`CAP:au-rba:FIRMMCRTD`). Static, so `fn G`
 * charts them without the app running.
 */
export const RBA_CATALOG_SERIES: readonly LoadedSeriesDefinition[] = RBA_SERIES.map((def) => ({
  id: `au-rba:${def.id}`,
  name: def.label,
  unit: unit(def),
  frequency: "daily",
  group: "Australia",
  tags: ["australia", "rba", def.group.toLowerCase(), ...(TAGS[def.id] ?? [])],
  description: `${def.label}, from RBA statistical table ${def.table.toUpperCase()} (series ${def.id}).`,
  publisher: PUBLISHER,
  url: TABLES_URL,
  ...(def.id === "FIRMMCRTD" ? { style: "step" as const } : {}),
  load: async ({ signal }) => {
    const table = await loadRbaTable(def.table, { signal });
    const series = table.data.get(def.id);
    if (!series || series.points.length === 0) throw new Error(`${def.label} has no observations`);
    const [warning] = refreshNotice(table);
    return {
      points: series.points,
      ...(warning ? { warning } : {}),
      attribution: { source: `RBA table ${def.table.toUpperCase()} ${def.id}`, publisher: PUBLISHER },
    };
  },
}));
