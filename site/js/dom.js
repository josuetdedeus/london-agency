// Small helpers for building page parts without ever writing visitor text as HTML.
import { trustedHtml } from "../runtime/trusted-types.js";
import { source } from "./photo.js";

/** A printed apostrophe in words, and never in feet and inches. */
export const curl = text => text.replace(/([A-Za-z])'(?=[A-Za-z\s.,;:?!)]|$)/g, "$1\u2019");

/** Make an element: el("p", { class: "x", onclick: f }, "text", child). */
export function el(tag, options = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(options ?? {})) {
    if (value === null || value === undefined || value === false) {
      continue;
    }
    if (key.startsWith("on")) {
      node.addEventListener(key.slice(2), value);
    } else if (key === "style") {
      node.style.cssText = value;
    } else {
      node.setAttribute(key, value === true ? "" : value);
    }
  }
  node.append(...children.flat().filter(child => child !== null && child !== undefined && child !== false).map(child => typeof child === "string" ? curl(child) : child));
  return node;
}
/** Parse HTML this site made itself, such as one of its own pages or a plan. */
export const parse = html => new DOMParser().parseFromString(trustedHtml(html), "text/html");
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A photograph from the library. ratio and fill are as in photo.js. */
export const picture = (photo, ratio, fill, alt = photo.alt) => el("img", { ...source(photo, ratio, fill), alt, loading: "lazy", decoding: "async", style: `background-color:${photo.tone}${photo.fit ? `;object-position:${photo.fit}` : ""}` });
