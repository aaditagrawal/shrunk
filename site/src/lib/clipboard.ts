export type CopyStatus = "idle" | "pending" | "copied" | "failed";

export function copyCode(
  code: string,
  clipboard: Pick<Clipboard, "writeText">,
  setStatus: (status: CopyStatus) => void,
) {
  clipboard.writeText(code);
  setStatus("copied");
}
