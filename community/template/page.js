// The page: the private brief, and the official assistant.
import { Listings } from "./listings.js";

const { records } = await (await fetch("listings.json")).json();
const listings = new Listings(records);
const form = document.querySelector("#brief");
const answer = document.querySelector("#brief-answer");
const ticked = name => [...form.querySelectorAll(`[name="${name}"]:checked`)].map(box => box.value);
const brief = () => ({
  ceiling: Number(form.elements.ceiling.value.replace(/[^\d]/g, "")) || 0, currency: form.elements.currency.value,
  bedrooms: Number(form.elements.bedrooms.value) || 0, wants: ticked("wants"), avoid: ticked("avoid"),
});
// The assistant's match_brief action calls this. Only the names that fit go any further.
globalThis.privateBrief = brief;
form.addEventListener("input", () => {
  const result = listings.match(brief());
  answer.textContent = !result.ok ? "Fill in anything above and the matches appear here."
    : result.matches.length ? `These fit: ${result.matches.map(match => `${match.name} (worth knowing: ${match.drawback})`).join(" ")}` : "Nothing fits all of that.";
});
form.addEventListener("submit", event => event.preventDefault());
try {
  const { boot } = await import("./runtime/index.js");
  const originUrl = new URL("./", location.href).href;
  await boot("#assistant", { originUrl, sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", originUrl).href });
} catch (error) {
  console.error(error);
  document.querySelector("#assistant").textContent = "The assistant could not load. The rest of the page still works.";
}
