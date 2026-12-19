import { plotObservations, type Point } from "../src/lib/observations.ts";

// LiveDemo renders only nonempty, time-ordered series. Fix flux to isolate path topology.
let points: Point[] = [{ ts: 1, value: 1 }];

export function observe(gap: 59999 | 60000 | 60001 | 120000) {
  if (points.length === 4) return;
  points.push({ ts: points[points.length - 1].ts + gap, value: 1 });
}

export function gapsStayOpen() {
  return plotObservations(points).every((p, i) =>
    (p.command === "L") === (i > 0 && points[i].ts - points[i - 1].ts <= 60000));
}

export function everyObservationIsDrawn() {
  const plot = plotObservations(points);
  // SVG M only moves the pen. A line paints both endpoints.
  return plot.length === points.length && plot.every((p, i) =>
    p.marker || p.command === "L" || plot[i + 1]?.command === "L");
}
