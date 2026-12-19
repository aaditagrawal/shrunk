import { readMeasurements } from "../src/lib/observations.ts";

let accepted = false;
let valid = false;
let ordered = true;

// TLC enumerates 32-bit arguments, so select the JS Date boundaries by name.
export function read(time: "zero" | "before" | "after" | "last" | "past", value: -1 | 0 | 1, bytes: -1 | 32) {
  const ts = { zero: 0, before: 1, after: 3, last: 8640000000000000, past: 8640000000000001 }[time];
  valid = time !== "zero" && time !== "past" && value === 1 && bytes === 32;
  const points = [{ ts: 2, value: 2 }, { ts, value }];
  try {
    const result = readMeasurements({
      points, count: 2, rawBytes: bytes, compressedBytes: 90, codec: "raw", updatedAt: null, stale: false,
    });
    accepted = true;
    ordered = result.points.length === 2 && result.points[0].ts < result.points[1].ts && points[0].ts === 2;
  } catch (error) {
    if (!(error instanceof Error) || error.message !== "Invalid measurement response") throw error;
    accepted = false;
  }
}

export const acceptsValidSnapshotsOnly = () => valid === accepted;
export const sortsWithoutMutating = () => !accepted || ordered;
