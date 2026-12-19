import { feedStatus, type Point } from "../src/lib/observations.ts";

// Normalize each snapshot to a latest timestamp of 1. Only its age matters.
let data: { points: Point[]; stale: boolean } | null = null;
let failed = false;
let loading = true;
let clock = 1;
let sampled = 1;

export function poll() {
  if (loading) return;
  loading = true;
}

export function receive(age: 0 | 599999 | 600000 | 600001, stale: boolean) {
  if (!loading) return;
  data = { points: [{ ts: 1, value: 1 }], stale };
  failed = false;
  loading = false;
  clock = 1 + age;
  sampled = clock;
}

export function empty() {
  if (!loading) return;
  data = { points: [], stale: true };
  failed = false;
  loading = false;
  clock = 1;
  sampled = clock;
}

export function fail() {
  if (!loading) return;
  failed = true;
  loading = false;
  sampled = clock;
}

// Deliver any due expiry timer, including while the next request is outstanding.
export function tick(age: 600000 | 600001) {
  if (!data?.points.length || clock >= 1 + age) return;
  const view: { status: string; expiresAt?: number } = feedStatus(data, failed, sampled);
  clock = 1 + age;
  if (view.expiresAt !== undefined && clock >= view.expiresAt) sampled = clock;
}

export function readingIsCurrent() {
  if (!data?.points.length) return true;
  const expected = failed || data.stale || clock - 1 > 600000 ? "Delayed data" : "Live observations";
  return feedStatus(data, failed, sampled).status === expected;
}

export function noReadingsAfterFailure() {
  if (data?.points.length) return true;
  const expected = failed ? "Unavailable" : data ? "Waiting for observations" : "Connecting";
  return feedStatus(data, failed, sampled).status === expected;
}
