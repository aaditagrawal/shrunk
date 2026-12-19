import { useEffect, useState } from "react";
import { copyCode, type CopyStatus } from "@/lib/clipboard";
import { cn } from "@/lib/utils";

function CopyIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15V5a2 2 0 0 1 2-2h10" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

export function CopyButton({
  code,
  className,
}: {
  code: string;
  className?: string;
}) {
  const [status, setStatus] = useState<CopyStatus>("idle");
  const copied = status === "copied";

  useEffect(() => {
    if (!copied) return;
    const timeout = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timeout);
  }, [copied]);

  return (
    <button
      type="button"
      className={cn(
        "relative z-10 flex h-7 w-7 items-center justify-center rounded-md border border-zinc-800 bg-zinc-900 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-zinc-50",
        className
      )}
      onClick={() => copyCode(code, navigator.clipboard, setStatus)}
    >
      <span className="sr-only">Copy</span>
      {copied ? (
        <span className="text-emerald-400">
          <CheckIcon />
        </span>
      ) : (
        <CopyIcon />
      )}
    </button>
  );
}
