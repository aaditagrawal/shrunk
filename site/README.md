# Website and live demo

Set the Vercel project root to `site/` and use the Vite preset. Connect an Upstash Redis database and enable the server-side `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` variables for the target environment. The Vercel integration's `KV_REST_API_URL` and `KV_REST_API_TOKEN` names also work. Use a separate database for Preview so branch deployments cannot write to production data. Redeploy after updating the environment.

`GET /api/demo` reads NOAA's public GOES long-band X-ray flux observations. While the page is open, the browser polls every minute. A Redis lease and cooldown let visitors share each refresh. A daily production cron also ingests readings when nobody is visiting. The feed overlaps recent observations and can catch up from NOAA's three-day window after an interruption.

Each observation has a 64-bit timestamp and a 64-bit value. The archive stores those 16 original bytes alongside the smaller of the Shrunk Gorilla and raw payloads in a v3 block. The chart compares the original bytes against complete blocks, including their headers and checksums. Redis representation and index overhead are outside that comparison. The archive evicts the oldest paired blocks when raw data exceeds 100,000,000 bytes or the oldest observation in a block passes 30 days. Idle keys also expire.

Run `npm ci` and `npm run build` in this directory. For a local site with its API, use `vercel dev` with the preview database configured. `npm run dev` runs the static frontend. Run `npm run typecheck` and `npm test` to check the site and demo. Archive tests need a local `redis-server` executable and start an isolated instance. Website CI also opens the emitted blocks with the repository's Rust reader.

## Check site behavior with TLA-ts

Run `npm run verify` from `site/` on Node 24. It runs TLA-ts 0.0.22 locally. Use `npm run verify -- -continue` to see additional traces after an invariant fails. Read the action names and arguments, not the line numbers in the generated `ProgramCode`. Check the frame for skipped exports and the final queue for unfinished searches. A thrown error can still stop a search with `-continue`.

The [models](verification) call the same TypeScript functions as the components. They check safety within these bounds:

| Model | Inputs and contract |
| --- | --- |
| `chart` | One to four ordered points with fixed positive flux and gaps of 59,999, 60,000, 60,001 or 120,000 ms. Every point needs a line endpoint or a marker. Never draw across a missing minute. |
| `copy` | One outstanding write, success, rejection, synchronous failure, dismissal and retry. Feedback must match the write after each event and its promise callbacks. |
| `feed` | One poll at a time, empty or one latest reading, both server stale flags, failure and retry. Sample ages 0, 599,999, 600,000 and 600,001 ms. A live reading expires after ten minutes, even mid-request. A failed poll with no readings means unavailable. |
| `header` | Five section positions at 95/96/97 px with 0/4/5 px left to scroll. Check active selection, bottom override and conditional class names. |
| `links` | Hash or path, no modifier or each single modifier, with or without a handler. Either the browser or the handler owns navigation. |
| `measurements` | Two points, timestamp 0/1/3 or the last valid Date millisecond or its successor, flux −1/0/1, raw bytes −1/32. Reject invalid samples and sort valid ones without changing the input. |

The models treat browser events as atomic steps and deliver a due expiry timer on a clock step. They do not prove timer punctuality, eventual network or clipboard completion, React scheduling, SVG geometry, animations, or backend behavior. The component tests exercise the wiring with controlled promises and timers.
