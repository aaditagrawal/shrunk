import { copyCode, type CopyStatus } from "../src/lib/clipboard.ts";

let feedback: CopyStatus | "threw" = "idle";
let outcome = "idle";
let resolveWrite: () => void;
let rejectWrite: (reason: string) => void;

function show(value: CopyStatus) {
  feedback = value;
}

// One clipboard operation at a time. Each action drains the promise microtasks.
export function click() {
  if (outcome === "pending") return;
  outcome = "pending";
  copyCode("demo", {
    writeText: () => new Promise<void>((resolve, reject) => {
      resolveWrite = resolve;
      rejectWrite = reject;
    }),
  }, show);
}

export function settle(success: boolean) {
  if (outcome !== "pending") return;
  outcome = success ? "copied" : "failed";
  if (success) resolveWrite();
  else rejectWrite("clipboard permission denied");
}

export function blocked() {
  if (outcome === "pending") return;
  outcome = "failed";
  try {
    copyCode("demo", { writeText: () => { throw new Error("blocked"); } }, show);
  } catch {
    feedback = "threw";
  }
}

export function dismiss() {
  if (outcome !== "copied" && outcome !== "failed") return;
  outcome = "idle";
  feedback = "idle";
}

export const feedbackMatchesWrite = () => feedback === outcome;
