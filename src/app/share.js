// Turns the screen the visitor is looking at into an image and hands it to the share menu.
import { domToBlob } from "modern-screenshot";

import { SITE } from "./site.js";

const ADDRESS = SITE.replace(/^https:\/\/|\/$/g, "");
// Things you can tap but cannot use in a picture.
const CONTROLS = ".calsw, .cta, .tips, .share, .report, .leafnav, .hint, .leaf.under, .box, .chips, .answer-card em, .approx, .pending, .sr, .links, .install, .toolbar button, .fields, button.cta";

/** A copy of the current screen with the app header, without its controls. */
export function poster(view, { name, title }) {
  const shot = document.createElement("div");
  shot.className = "app shot";
  const logo = document.querySelector(".logo").cloneNode();
  const header = document.createElement("header");
  const mark = document.querySelector(".mark").cloneNode(true);
  mark.removeAttribute("id");
  header.append(logo, mark);
  const main = document.createElement("main");
  if (title) main.append(Object.assign(document.createElement("h2"), { className: "shot-title", textContent: title }));
  for (const child of view.children) main.append(child.cloneNode(true));
  main.querySelectorAll(CONTROLS).forEach((el) => el.remove());
  // Arrows keep their space so the month name stays centred.
  main.querySelectorAll(".nav").forEach((el) => (el.style.visibility = "hidden"));
  main.querySelectorAll("select").forEach((el) => el.replaceWith(Object.assign(document.createElement("span"), { textContent: el.selectedOptions[0]?.textContent || el.options[0].textContent })));
  main.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
  const footer = Object.assign(document.createElement("p"), { className: "shot-foot", textContent: name + " · " + ADDRESS });
  shot.append(header, main, footer);
  return shot;
}

async function render(view, words) {
  // Off screen, at phone width, so the picture looks the same from any device.
  const holder = Object.assign(document.createElement("div"), { className: "shot-holder" });
  const shot = poster(view, words);
  // A town dropdown loses its choice when copied: read it from the live screen.
  const chosen = view.querySelector(".leaf.top select, .tool .pray select")?.selectedOptions[0]?.textContent;
  const town = shot.querySelector(".pray h3 span:last-child");
  if (chosen && town) town.textContent = chosen;
  holder.append(shot);
  document.body.append(holder);
  try {
    await document.fonts.ready;
    return await domToBlob(shot, { scale: 1080 / shot.offsetWidth, backgroundColor: "#f5f0e3" });
  } finally {
    holder.remove();
  }
}

export const caption = (sharedBy) => `${sharedBy}: ${SITE}`;

/** Returns "paste" when the caption still needs pasting, "again" when the picture is ready but needs another tap. */
export async function shareView(view, words, ready) {
  const text = caption(words.sharedBy);
  // WhatsApp on Apple devices can drop the picture when text comes with it: send it alone and copy the caption.
  const apple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  if (apple) navigator.clipboard?.writeText(text).catch(() => {});
  const file = ready || new File([await render(view, words)], "kerala-calendar.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share(apple ? { files: [file] } : { files: [file], text });
      return { status: apple ? "paste" : "" };
    } catch (e) {
      if (e.name === "AbortError") return { status: "" }; // closed the share menu
      // Drawing took longer than the browser allows after a tap.
      if (e.name === "NotAllowedError" && !ready) return { status: "again", file };
    }
  }
  const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: file.name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  return { status: "" };
}
