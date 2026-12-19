import { handleLinkClick } from "../src/lib/utils.ts";

let prevented = false;
let handled = false;
let shouldHandle = false;

export function click(href: "#live" | "/run", modifier: "none" | "ctrl" | "alt" | "shift" | "meta", callback: boolean) {
  prevented = false;
  handled = false;
  shouldHandle = callback && modifier === "none" && href === "/run";
  handleLinkClick({
    ctrlKey: modifier === "ctrl",
    altKey: modifier === "alt",
    shiftKey: modifier === "shift",
    metaKey: modifier === "meta",
    preventDefault() { prevented = true; },
  }, href, callback ? () => { handled = true; } : undefined);
}

export const exactlyOneRoute = () => prevented === handled && handled === shouldHandle;
