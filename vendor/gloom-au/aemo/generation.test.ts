import { describe, expect, test } from "bun:test";
import { FUELS, OPEN_ELECTRICITY_FUELS, type MixHistory } from "./fuel";
import { historySeries } from "./generation";

const HOUR = 3_600_000;
const fuel = (id: string) => [...FUELS, ...OPEN_ELECTRICITY_FUELS].find((entry) => entry.id === id)!;

function history(): MixHistory {
  const times = [0, HOUR, 2 * HOUR];
  const at = (values: number[]) => values.map((mw, index) => ({ at: times[index]!, mw }));
  return {
    region: "SA1",
    report: "48H",
    times,
    series: [
      { fuel: fuel("gas"), points: at([400, 300, 200]) },
      { fuel: fuel("liquid"), points: at([0, 0, 0]) },
      { fuel: fuel("wind"), points: at([600, 700, -2]) },
      { fuel: fuel("battery"), points: at([0, 50, 100]) },
      { fuel: fuel("battery-charging"), points: at([-20, 0, 0]) },
    ],
  };
}

describe("historySeries", () => {
  test("the mix is a stacked area on market time, each fuel's own MW in the legend", () => {
    const series = historySeries(history(), null);
    const main = series.filter((entry) => entry.panelId === "main");
    expect(main.map((entry) => entry.id)).toEqual(["fuel:gas", "fuel:wind"]);
    expect(main.every((entry) => entry.stacked && entry.style === "band")).toBe(true);
    expect(main.every((entry) => entry.unit === "MW" && entry.axis === "left")).toBe(true);
    expect(main[0]!.timeBasis).toEqual({ kind: "market", timeZone: "Australia/Brisbane", cadenceMs: HOUR });
    const [gas, wind] = main;
    expect(gas!.points.map((point) => point.value)).toEqual([400, 300, 200]);
    expect(wind!.points.map((point) => [point.low, point.high, point.rawValue])).toEqual([[400, 1000, 600], [300, 1000, 700], [200, 200, 0]]);
  });

  test("batteries and the price stay in their own panel, unstacked", () => {
    const series = historySeries(history(), new Map([[HOUR, 120]]));
    const lower = series.filter((entry) => entry.panelId === "battery");
    expect(lower.map((entry) => entry.id)).toEqual(["fuel:battery", "fuel:battery-charging", "price"]);
    expect(lower.some((entry) => entry.stacked)).toBe(false);
  });
});
