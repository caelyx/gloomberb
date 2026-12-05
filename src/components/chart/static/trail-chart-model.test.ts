import { expect, test } from "bun:test";
import { buildTrailChart, TRAIL_AGE_FADE, TRAIL_MAX_FADE } from "./trail-chart-model";

test("trail edges fade from the newest toward the oldest", () => {
  const points = [101, 102, 103, 104].map((x, i) => ({ x, y: 100 + i, date: `2026-01-0${i + 1}` }));
  const chart = buildTrailChart([{ id: "t", label: "T", color: "#ff0000", points }], 100, "#888888", "#000000");
  const reds = chart.series
    .filter((series) => series.id.includes(":edge:"))
    .map((series) => parseInt(series.color.slice(1, 3), 16));
  expect(reds).toEqual([...reds].sort((a, b) => a - b));
  expect(reds.at(-1)).toBe(255);
  expect(reds[0]).toBe(Math.round(255 * (1 - TRAIL_AGE_FADE)));
  expect(chart.series.at(-1)!.color).toBe("#ff0000");
  // A trail already faded behind the selection compounds with age, but its oldest edge stops at the cap.
  const faded = buildTrailChart([{ id: "t", label: "T", color: "#ff0000", fade: 0.55, points }], 100, "#888888", "#000000");
  const fadedReds = faded.series
    .filter((series) => series.id.includes(":edge:"))
    .map((series) => parseInt(series.color.slice(1, 3), 16));
  expect(fadedReds[0]).toBe(Math.round(255 * (1 - TRAIL_MAX_FADE)));
  expect(fadedReds.at(-1)).toBe(Math.round(255 * 0.45));
});
