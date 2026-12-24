// The page of Second Reading: choose a house, read its record at the agency, print the report.
import { agencies, agency, log, onCall } from "./agencies.js";
import { secondReading } from "./questions.js";

const $ = selector => document.querySelector(selector);
const el = (tag, props = {}, ...children) => {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) key.startsWith("on") ? node.addEventListener(key.slice(2), value) : node.setAttribute(key, value);
  node.append(...children.flat().filter(child => child || child === 0));
  return node;
};
const MARKS = {
  missing: "M3 25C8 19 12 11 16 5c4 7 7 13 13 19",
  touched: "M3 17c4-6 6-6 9 0s6 6 9 0 5-6 8-1",
  answered: "M4 17c3 3 5 6 7 10C15 17 21 9 29 3",
};
function mark(kind) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 32 30");
  svg.setAttribute("class", `mark ${kind}`);
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", MARKS[kind]);
  svg.append(path);
  return svg;
}
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const when = date => { const [year, month] = String(date ?? "").split("-"); return month ? `${MONTHS[month - 1]} ${year}` : year; };
const from = item => [item.source, when(item.date)].filter(Boolean).join(", ");
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const part = (title, note, list, kind) => list.length ? el("section", { class: kind }, el("h3", {}, title), note && el("p", { class: "note" }, note), el("ul", {}, list)) : "";

const report = $("#report");
let turn = 0;

/** Read one record and lay out the report. The assistant's action calls this too. */
async function show(agencyId, houseId) {
  const mine = ++turn;
  const at = agency(agencyId);
  report.setAttribute("aria-busy", "true");
  $("#house").value = `${agencyId}/${houseId}`;
  let read;
  try {
    read = secondReading(await at.record(houseId));
  } catch (error) {
    if (mine === turn) fail(error, () => show(agencyId, houseId));
    throw error;
  }
  if (mine !== turn) return read;
  const { missing, touched, answered, against } = read;
  report.replaceChildren(
    el("header", {},
      el("h2", {}, read.name), el("p", { class: "note" }, `${read.place}. ${read.price}. ${read.label}. Record read from ${at.name}.`),
      el("p", { class: "sum" }, `We asked ${read.asked} questions. The record answers ${answered.length} in full${touched.length ? ` and ${touched.length} in part` : ""}. ${missing.length ? `It says nothing on ${missing.length}.` : "It is silent on none."}`)),
    part("Ask these at the viewing", "The record does not say. That is not a fault in the house. It is a question nobody has written down.",
      missing.map(line => el("li", {}, mark("missing"), el("div", {}, el("strong", {}, line.ask), el("p", {}, line.why)))), "missing"),
    part("Ask for the rest of the answer", "The record mentions these, and stops.",
      touched.map(line => el("li", {}, mark("touched"), el("div", {}, el("strong", {}, line.ask), el("p", {}, `“${line.says}” `, el("cite", {}, from(line)))))), "touched"),
    part("What the agency admits", "",
      against.map(item => el("li", {}, el("div", {}, el("p", {}, `${item.text} `, el("cite", {}, from(item)))))), "against"),
    part("What the record answers", "",
      answered.map(line => el("li", {}, mark("answered"), el("div", {}, el("strong", {}, line.ask), el("p", {}, `${line.says} `, el("cite", {}, `${from(line)}${line.old ? ". More than a year old, so ask again" : ""}`))))), "answered"),
    el("p", { class: "acts" }, el("button", { type: "button", onclick: () => print() }, "Print the questions"), el("a", { href: at.link(houseId) }, `See ${read.name} at ${at.name}`)),
  );
  report.removeAttribute("aria-busy");
  document.title = `${read.name}, read again. Second Reading`;
  history.replaceState(null, "", `#${agencyId}/${houseId}`);
  return read;
}
globalThis.showReading = show;

function fail(error, again) {
  report.removeAttribute("aria-busy");
  report.replaceChildren(el("h2", {}, "No answer from the agency"), el("p", {}, error.message), el("p", {}, "If you are running this on your own computer, start it with “npm start”, which opens both sites."), el("p", { class: "acts" }, el("button", { type: "button", onclick: again }, "Ask again")));
}

/** What a call to another site's bridge asked for, in words. The action's own name is printed after it. */
function inWords({ name, args }) {
  const id = Object.values(args)[0];
  const house = [...$("#house").options].find(option => option.value.endsWith(`/${id}`))?.textContent.split(",")[0];
  return name.startsWith("search_") ? "Which houses do you have?" : name.startsWith("read_") ? `Read the record of ${house ?? id}.` : name === "match_brief" ? "What is in this visitor's private brief?" : "";
}

onCall(() => {
  $("#calls").replaceChildren(...log.map(entry => el("li", {},
    el("strong", {}, `${entry.agency} ${entry.answer === "refused" ? "refused" : entry.answer === "answered" ? "answered" : "is reading"}`), " ",
    inWords(entry), " ", el("code", {}, entry.name), " ",
    el("span", {}, `${entry.at.toLocaleTimeString("en-GB")}${entry.size ? `. ${Math.max(1, Math.round(entry.size / 1024))} KB of public record came back` : ""}`))).reverse());
});

$("#try").addEventListener("click", async () => {
  const says = $("#tried");
  says.textContent = "Asking.";
  try {
    await agency("droveway").call("match_brief");
    says.textContent = "It answered. It should not have. Please tell Droveway.";
  } catch (error) {
    says.replaceChildren(`Refused. Droveway's bridge said: “${error.message}” It shares three questions with other sites, and this is not one of them.`);
  }
});

async function start() {
  const pick = $("#house");
  const lists = await Promise.all(agencies.map(async at => ({ at, houses: await at.houses().catch(error => ({ error })) })));
  const open = lists.filter(({ houses }) => Array.isArray(houses) && houses.length);
  if (!open.length) {
    pick.replaceChildren(el("option", {}, "No agency answered"));
    return fail(lists[0].houses.error ?? new Error("No houses were listed."), () => location.reload());
  }
  pick.replaceChildren(...open.map(({ at, houses }) => el("optgroup", { label: at.name }, houses.map(house => el("option", { value: `${at.id}/${house.id}` }, `${house.name}, ${house.place}`)))));
  pick.disabled = false;
  pick.addEventListener("change", () => show(...pick.value.split("/")).catch(() => {}));
  const asked = decodeURIComponent(location.hash.slice(1));
  const first = [...pick.options].some(option => option.value === asked) ? asked : pick.options[0].value;
  await show(...first.split("/")).catch(() => {});
}
start();
import("./assistant.js").then(({ startAssistant }) => startAssistant($("#talk-note")));
