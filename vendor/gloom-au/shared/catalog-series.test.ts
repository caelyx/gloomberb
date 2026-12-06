import { describe, expect, test } from "bun:test";
import { validateSeriesDefinition } from "gloomberb/time-series";
import manifest from "../gloom.json";
import { absChartSource } from "../abs/chart";
import { ABS_CATALOG_SERIES } from "../abs/series";
import { ABS_SERIES } from "../abs/model";
import { RBA_CATALOG_SERIES } from "../rba/series";
import { RBA_SERIES } from "../rba/model";
import { AU_CATALOG_SERIES } from "./catalog-series";
import { createAuChartSeriesCapability, registerChartSource } from "./chart-series";

/** The words the host's registry refuses in a label: the second-level name of each non-government host. */
function forbiddenWords(hosts: readonly string[]): string[] {
  return hosts.flatMap((host) => {
    const labels = host.toLowerCase().split(".");
    if (labels.at(-1) === "gov" || (labels.at(-2) === "gov" && labels.at(-1)?.length === 2)) return [];
    const name = labels.length >= 2 ? labels[labels.length - 2]! : labels[0]!;
    return name.length >= 3 ? [name] : [];
  });
}

describe("catalogue series", () => {
  test("every RBA and ABS series is a static catalogue series", () => {
    expect(RBA_CATALOG_SERIES.map((series) => series.id)).toEqual(RBA_SERIES.map((def) => `au-rba:${def.id}`));
    expect(ABS_CATALOG_SERIES.map((series) => series.id)).toEqual(ABS_SERIES.map((def) => `au-abs:${def.id}`));
    expect(AU_CATALOG_SERIES).toEqual([...RBA_CATALOG_SERIES, ...ABS_CATALOG_SERIES]);
  });

  test("each passes the host's checks, with the plugin's hosts", () => {
    const words = forbiddenWords(manifest.hosts);
    for (const series of AU_CATALOG_SERIES) {
      expect(() => validateSeriesDefinition(series, { forbiddenWords: words })).not.toThrow();
    }
    expect(new Set(AU_CATALOG_SERIES.map((series) => series.id)).size).toBe(AU_CATALOG_SERIES.length);
  });

  test("names, units and search words", () => {
    const byId = new Map(AU_CATALOG_SERIES.map((series) => [series.id, series]));
    const cash = byId.get("au-rba:FIRMMCRTD")!;
    expect(cash.name).toBe("RBA cash rate target");
    expect(cash.unit).toBe("%");
    expect(cash.tags).toContain("cash rate");
    expect(cash.publisher).toBe("Reserve Bank of Australia");
    expect(byId.get("au-rba:FXRUSD")!.unit).toBe("USD");
    expect(byId.get("au-rba:FXRTWI")!.unit).toBe("index");
    expect(byId.get("au-abs:cpi")!.tags).toContain("inflation");
    expect(byId.get("au-abs:cpi")!.frequency).toBe("monthly");
    expect(byId.get("au-abs:wpi")!.frequency).toBe("quarterly");
    expect(byId.get("au-abs:employment-change")!.unit).toBe("thousand jobs");
  });

  test("the chart catalogue no longer lists RBA and ABS twice, but saved charts still resolve", async () => {
    registerChartSource(absChartSource);
    const { provider } = createAuChartSeriesCapability();
    const listed = (await provider.search!({ query: "", limit: 500 })).map((item) => item.seriesId);
    expect(listed.some((id) => id.startsWith("rba:") || id.startsWith("abs:"))).toBe(false);
    // An unknown id still says whose it is, so the old ids are still read.
    await expect(provider.resolve({ seriesId: "rba:NOPE", viewport: { range: "1Y", resolution: "auto" } } as never)).rejects.toThrow(/Unknown RBA series/);
    await expect(provider.resolve({ seriesId: "abs:nope", viewport: { range: "1Y", resolution: "auto" } } as never)).rejects.toThrow(/Unknown ABS series/);
  });
});
