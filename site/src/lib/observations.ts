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
  return points.map((point, index) => ({
    ...point,
    command: index === 0 || point.ts - points[index - 1].ts > 60_000 ? "M" : "L",
    marker: index === points.length - 1,
  }));
}

export function feedStatus(data: { points: Point[]; stale: boolean } | null, failed: boolean, now: number) {
  const points = data?.points ?? [];
  const latest = points[points.length - 1];
  const stale = !!data && (data.stale || failed || !!latest && now - latest.ts > 10 * 60_000);
  const status = !data ? failed ? "Unavailable" : "Connecting" : !latest ? "Waiting for observations" : stale ? "Delayed data" : "Live observations";
  return { points, latest, stale, status };
}
