import { activeSection, cn } from "../src/lib/utils.ts";

let active = 0;
let expected = 0;

// Put one of the five sections either side of the header threshold.
export function scroll(index: 0 | 1 | 2 | 3 | 4, top: 95 | 96 | 97, remaining: 0 | 4 | 5) {
  const tops = [0, 1, 2, 3, 4].map(i => top + (i - index) * 500);
  active = activeSection(tops, remaining);
  expected = remaining < 5 ? 4 : top === 97 && index > 0 ? index - 1 : index;
}

export const highlightsCurrentSection = () => active === expected;
export const conditionalClasses = () =>
  cn("nav", active === 0 && "first", undefined, null, active === 4 && "last") ===
    (active === 0 ? "nav first" : active === 4 ? "nav last" : "nav");
