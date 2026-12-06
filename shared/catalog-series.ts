import type { SeriesDefinition } from "gloomberb/time-series";
import { ABS_CATALOG_SERIES } from "../abs/series";
import { RBA_CATALOG_SERIES } from "../rba/series";

/**
 * The plugin's static data-catalogue series (`GloomPlugin.series`): the RBA
 * and ABS statistics. NEM series stay on the chart capability (chart-series.ts)
 * because they read on market time (AEST), which a catalogue series cannot set.
 */
export const AU_CATALOG_SERIES: readonly SeriesDefinition[] = [...RBA_CATALOG_SERIES, ...ABS_CATALOG_SERIES];
