export type CopyStatus = "idle" | "pending" | "copied" | "failed";

export async function copyCode(
  code: string,
  clipboard: Pick<Clipboard, "writeText">,
  setStatus: (status: CopyStatus) => void,
) {
  setStatus("pending");
  try {
    await clipboard.writeText(code);
  } catch {
    setStatus("failed");
    return;
  }
  setStatus("copied");
}
