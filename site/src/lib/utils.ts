type ClassValue = string | number | false | null | undefined;

export function cn(...values: ClassValue[]) {
  return values.filter(Boolean).join(" ");
}

export function activeSection(tops: (number | undefined)[], remaining: number) {
  if (remaining <= 4) return tops.length - 1;
  let active = 0;
  tops.forEach((top, index) => {
    if (top !== undefined && top <= 96) active = index;
  });
  return active;
}

export function handleLinkClick(
  event: Pick<MouseEvent, "metaKey" | "ctrlKey" | "shiftKey" | "altKey" | "preventDefault">,
  href: string,
  navigate?: () => void,
) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (href.startsWith("#") || !navigate) return;
  event.preventDefault();
  navigate();
}
