// The two sides of the private brief, shown on both home pages: what you write, and the
// whole of what the assistant is told. The build and the page share this one drawing of it.
import { money } from "./agency.js";
import { leaks, readBrief, told, weigh } from "./brief.js";

export const EXAMPLES = {
  london: { ceiling: 12000000, currency: "GBP", reasons: "My father cannot manage stairs now, and we have not told the family.", wants: ["stepFree"], avoid: [], places: ["london", "country"] },
  west: { ceiling: 15000000, currency: "USD", reasons: "We sold the firm in May. Nobody in town knows yet.", wants: [], avoid: ["winterRoad"], places: ["montana", "wyoming"] },
};

const esc = text => String(text).replace(/[&<>"]/g, sign => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[sign]);

/** The right-hand side, made from the very object the assistant would receive. */
export function toldSide(raw, houses, whole = false) {
  const brief = readBrief(raw);
  const given = told(whole ? brief : { ...brief, bedrooms: brief.bedrooms ?? 1 }, houses);
  const text = JSON.stringify(given);
  const found = leaks(text, brief);
  const out = weigh(brief, houses).filter(item => item.out).length;
  const looked = [brief.ceiling && money({ amount: brief.ceiling, currency: brief.currency }), brief.reasons && "your reason"].filter(Boolean);
  const list = (given.matches ?? []).map(match => `<li><strong>${esc(match.name)}</strong> ${esc(match.place)}. ${esc(match.about)} <em>Against it: ${esc(match.drawback)}</em></li>`).join("");
  const heard = list ? `<ol class="hears">${list}</ol>` : `<p class="hears-none">${given.ok ? "That no house fits. Nothing about why." : "That there is no brief yet."}</p>`;
  const check = looked.length ? `We searched those words for ${looked.join(" and ")}. ${found.length ? `Found: ${found.join(", ")}.` : looked.length === 1 ? "It is not there." : "Neither is there."}` : "You have not written anything private yet.";
  const exact = `<details><summary>Read it word for word</summary><pre tabindex="0">${esc(JSON.stringify(given, null, 1))}</pre></details>`;
  return { first: given.matches?.[0]?.name ?? null, heard, check, exact, html: `${heard}\n<p class="hears-check">${check}</p>\n${exact}`, out };
}
