export type Point = { ts: number; value: number };
export type Measurements = {
  points: Point[];
  rawBytes: number;
  compressedBytes: number;
  count: number;
  updatedAt: number | null;
  codec: string | null;
  stale: boolean;
};

export function readMeasurements(value: unknown): Measurements {
  if (!value || typeof value !== "object") throw new Error("Invalid measurement response");
  const data = value as Measurements;
  if (!Array.isArray(data.points) || !data.points.every(point =>
    point && Number.isSafeInteger(point.ts) && point.ts > 0 && point.ts <= 8.64e15 &&
    Number.isFinite(point.value) && point.value > 0
  ) || ![data.rawBytes, data.compressedBytes, data.count].every(value =>
    Number.isSafeInteger(value) && value >= 0
  ) || !(data.updatedAt === null || (Number.isSafeInteger(data.updatedAt) && data.updatedAt > 0 && data.updatedAt <= 8.64e15)) ||
    !(data.codec === null || typeof data.codec === "string") || typeof data.stale !== "boolean") {
    throw new Error("Invalid measurement response");
  }
  return { ...data, points: [...data.points].sort((a, b) => a.ts - b.ts) };
}

export function plotObservations(points: Point[]) {
  // A missing minute stays a gap instead of implying an observation there.
  const startsSegment = (i: number) => i === 0 || points[i].ts - points[i - 1].ts > 60_000;
  return points.map((point, index) => {
    const start = startsSegment(index);
    return {
      ...point,
      command: start ? "M" : "L",
      marker: index === points.length - 1 || (start && startsSegment(index + 1)),
    };
  });
}

export function feedStatus(data: { points: Point[]; stale: boolean } | null, failed: boolean, now: number) {
  const points = data?.points ?? [];
  const latest = points[points.length - 1];
  if (!latest) {
    const status = failed ? "Unavailable" : data ? "Waiting for observations" : "Connecting";
    return { points, latest, stale: !!data?.stale || failed, status };
  }
  // The feed is current through exactly ten minutes, inclusive.
  const expiresAt = latest.ts + 10 * 60_000 + 1;
  const stale = failed || !!data?.stale || now >= expiresAt;
  const status = stale ? "Delayed data" : "Live observations";
  return { points, latest, stale, status, expiresAt: stale ? undefined : expiresAt };
}
