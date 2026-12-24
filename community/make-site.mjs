// Turns an agency's listings file into a working agentic website.
//   node community/make-site.mjs listings.csv --name "Agency name" --out my-site
// The listings may be a CSV with a heading row, or JSON holding house records. The format is
// in community/README.md. Run "npm run setup" once first: it fetches the official tools.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const here = fileURLToPath(new URL("./template/", import.meta.url));
const builder = join(root, ".tools/agentic-web/skills/agentify-website/scripts/build_network.mjs");
const stop = message => { console.error(message); process.exit(1); };

const args = process.argv.slice(2);
const option = name => args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
const input = args.find((arg, i) => !arg.startsWith("--") && !args[i - 1]?.startsWith("--"));
const name = (option("--name") ?? "").replace(/["{}\\$\n]/g, "").trim();
const out = option("--out");
if (!input || !name || !out) stop('Usage: node community/make-site.mjs listings.csv --name "Agency name" --out my-site');
if (!existsSync(builder)) stop('The official tools are missing. Run "npm run setup" once, then try again.');
if (existsSync(join(out, "index.html")) && !args.includes("--replace")) stop(`${out} already holds a site. Add --replace to write over it.`);

const esc = text => String(text ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const clean = (text, max) => String(text ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const web = url => { try { return new URL(url).protocol === "https:" ? new URL(url).href : undefined; } catch { return undefined; } };
const slug = text => clean(text, 60).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "property";

/** Rows of a CSV file, quotes and commas inside quotes included. */
function parseCsv(text) {
  const rows = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const row = rows.at(-1);
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { row[row.length - 1] += '"'; i++; }
      else if (c === '"') quoted = false;
      else row[row.length - 1] += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") row.push("");
    else if (c === "\n") rows.push([""]);
    else if (c !== "\r") row[row.length - 1] += c;
  }
  const [heads, ...body] = rows.filter(row => row.some(cell => cell.trim()));
  return body.map(row => Object.fromEntries(heads.map((head, i) => [head.replace(/^\uFEFF/, "").trim(), (row[i] ?? "").trim()])));
}

const KNOWN = ["id", "name", "place", "price", "currency", "bedrooms", "summary", "has", "worth knowing", "status", "source", "checked", "photo", "photo alt", "photo by", "photo credit", "link"];
/** Any column the kit does not know becomes a fact, so nothing in the file is lost. */
function fromRow(row) {
  const low = Object.fromEntries(Object.entries(row).map(([key, value]) => [key.toLowerCase(), value]));
  const list = text => (text ?? "").split(";").map(part => part.trim()).filter(Boolean);
  const source = low.source || undefined;
  const date = low.checked || undefined;
  return {
    id: low.id, name: low.name, place: low.place, price: { amount: Number((low.price ?? "").replace(/[^\d.]/g, "")), currency: low.currency || "GBP" },
    bedrooms: low.bedrooms === "" ? undefined : low.bedrooms, summary: low.summary, status: low.status, has: list(low.has), link: low.link,
    facts: Object.entries(row).filter(([key, value]) => value && !KNOWN.includes(key.toLowerCase())).map(([label, value]) => ({ label, value, source, date })),
    worth: list(low["worth knowing"]).map(text => ({ text, source, date })),
    photos: low.photo ? [{ url: low.photo, alt: low["photo alt"], by: low["photo by"], credit: low["photo credit"] }] : [],
  };
}

function check(raw, i, seen) {
  const at = `Property ${i + 1}${raw.name ? ` (${raw.name})` : ""}`;
  if (!clean(raw.name, 80)) stop(`${at} has no name.`);
  if (!clean(raw.place, 80)) stop(`${at} has no place.`);
  if (!(Number(raw.price?.amount) > 0) || !/^[A-Z]{3}$/.test(raw.price?.currency ?? "")) stop(`${at} needs a price above zero and a three-letter currency, such as GBP.`);
  let id = slug(raw.id || raw.name);
  while (seen.has(id)) id += "-2";
  seen.add(id);
  const bedrooms = raw.bedrooms === undefined || raw.bedrooms === null ? undefined : Number(raw.bedrooms);
  return {
    id, name: clean(raw.name, 80), place: clean(raw.place, 80), price: { amount: Number(raw.price.amount), currency: raw.price.currency },
    ...(Number.isInteger(bedrooms) && { bedrooms }), summary: clean(raw.summary, 600), status: clean(raw.status, 40) || "Status not given",
    has: [...new Set((raw.has ?? []).map(tag => clean(tag, 40).toLowerCase()).filter(Boolean))],
    facts: (raw.facts ?? []).map(fact => ({ label: clean(fact.label, 60), value: clean(fact.value, 400), source: clean(fact.source, 80) || "Source not given", ...(fact.date && { date: clean(fact.date, 10) }) })),
    worth: (raw.worth ?? []).map(item => ({ text: clean(item.text, 400), source: clean(item.source, 80) || "Source not given", ...(item.date && { date: clean(item.date, 10) }) })),
    photos: (raw.photos ?? []).filter(photo => web(photo.url)).map(photo => ({ url: web(photo.url), alt: clean(photo.alt, 200) || clean(raw.name, 80), by: clean(photo.by, 80), ...(web(photo.credit) && { credit: web(photo.credit) }) })),
    ...(web(raw.link) && { link: web(raw.link) }),
  };
}

const text = readFileSync(input, "utf8");
const json = /^\s*[[{]/.test(text) ? JSON.parse(text) : null;
const raw = json ? json.records ?? json.houses ?? json : parseCsv(text).map(fromRow);
if (!Array.isArray(raw) || !raw.length) stop("No properties were found in that file.");
const seen = new Set();
const records = raw.map((record, i) => check(record, i, seen));

const money = ({ amount, currency }) => new Intl.NumberFormat("en-GB", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
const source = item => `<cite>${esc([item.source, item.date].filter(Boolean).join(", "))}</cite>`;
const property = record => `<article class="property" id="${record.id}">
  ${record.photos.slice(0, 1).map(photo => `<figure style="margin:0"><img src="${esc(photo.url)}" alt="${esc(photo.alt)}" loading="lazy">${photo.by ? `<figcaption class="dim">Photograph: ${photo.credit ? `<a href="${esc(photo.credit)}">${esc(photo.by)}</a>` : esc(photo.by)}</figcaption>` : ""}</figure>`).join("")}
  <h2>${esc(record.name)}</h2>
  <p class="dim">${esc([record.place, money(record.price), record.bedrooms !== undefined && `${record.bedrooms} bedrooms`, record.status].filter(Boolean).join(". "))}</p>
  <p>${esc(record.summary)}</p>
  <h3>Worth knowing</h3>
  ${record.worth.length ? `<ul>${record.worth.map(item => `<li>${esc(item.text)}. ${source(item)}</li>`).join("").replaceAll("..", ".")}</ul>` : "<p>Nothing is recorded. Ask before you visit.</p>"}
  <dl>${record.facts.map(fact => `<div><dt>${esc(fact.label)}</dt><dd>${esc(fact.value)}</dd><dd>${source(fact)}</dd></div>`).join("")}</dl>
  ${record.link ? `<p><a href="${esc(record.link)}">The agency's page for ${esc(record.name)}</a></p>` : ""}
</article>`;
const tags = [...new Set(records.flatMap(record => record.has))].sort();
const boxes = field => tags.map(tag => `<label><input type="checkbox" name="${field}" value="${esc(tag)}"> ${esc(tag)}</label>`).join("");
const hosts = [...new Set(records.flatMap(record => record.photos.map(photo => new URL(photo.url).origin)))];
const csp = ["default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", `img-src 'self' data: ${hosts.join(" ")}`.trim(), "connect-src 'self' https: http://localhost:* http://127.0.0.1:*",
  "worker-src 'self' blob:", "frame-src 'none'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "require-trusted-types-for 'script'", "trusted-types agentify-website"].join("; ");
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(name)}</title>
<link rel="icon" href="data:,">
<link rel="stylesheet" href="kit.css">
<script type="module" src="page.js"></script>
</head>
<body><main class="page">
<h1>${esc(name)}</h1>
<p>${records.length} ${records.length === 1 ? "property" : "properties"}. Every fact shows who said it and when.</p>
${records.map(property).join("\n")}
<form id="brief" autocomplete="off">
  <h2>Your private brief</h2>
  <p>This is read in your browser and sent nowhere. The assistant is told only which properties fit.</p>
  <label>The most you would pay <input name="ceiling" inputmode="numeric"></label>
  <label>Currency <select name="currency">${[...new Set(records.map(record => record.price.currency))].map(code => `<option>${code}</option>`).join("")}</select></label>
  <label>Fewest bedrooms <input name="bedrooms" type="number" min="0" max="50"></label>
  ${tags.length ? `<fieldset><legend>You would like</legend>${boxes("wants")}</fieldset><fieldset><legend>You would refuse</legend>${boxes("avoid")}</fieldset>` : ""}
  <p id="brief-answer" role="status">Fill in anything above and the matches appear here.</p>
</form>
<h2>Ask about a property</h2>
<p class="dim">The assistant answers from the records above. It works without a key. Your own AI key gives fuller answers, and stays in this browser.</p>
<div id="assistant"><div data-ns-slot="header"></div><div data-ns-slot="chat"></div><div data-ns-slot="agents"></div>
<details class="key"><summary>Use your own AI model</summary><p>Optional. If you add a key, what you type and the records it reads go to the provider you choose. The key stays in this browser.</p><div data-ns-slot="settings"></div></details></div>
</main></body>
</html>
`;

const target = resolve(out);
const write = (file, content) => writeFileSync(join(target, file), content);
mkdirSync(join(target, "bridge"), { recursive: true });
// "npm start" lends its own copy of the runtime to a site made with --no-runtime.
if (!args.includes("--no-runtime")) cpSync(join(root, "site/runtime"), join(target, "runtime"), { recursive: true });
for (const file of ["listings.js", "reads.js", "reader.js", "site-actions.js", "page.js", "kit.css"]) cpSync(join(here, file), join(target, file));
cpSync(join(here, "bridge-actions.js"), join(target, "bridge/bridge-actions.js"));
write("listings.json", `${JSON.stringify({ format: "house-record/1", records }, null, 1)}\n`);
write("index.html", html);
const plainFirst = records[0].name.replace(/["{}\\$]/g, "");
const fill = text => text.replaceAll("{{NAME}}", name).replaceAll("{{FIRST}}", plainFirst);
write("agency.hocon", fill(readFileSync(join(here, "network.hocon"), "utf8")));
const manifest = JSON.parse(readFileSync(join(root, "site/agent-manifest.json"), "utf8"));
manifest.brand = name;
Object.assign(manifest.networks[0], {
  name: "agency", front_man: "front_desk", hocon: "./agency.network.json",
  description: `Answers questions about ${name}'s listed properties from their records, with sources, dates and drawbacks. Compares two and matches a private brief on the visitor's own device.`,
  sample_queries: ["What do you have?", `What is wrong with ${plainFirst}?`, "Match my private brief."],
});
Object.assign(manifest.agent_mcp, { network: "agency", front_man: "front_desk" });
manifest.linking.exports = [{ network: "agency", front_man: "front_desk", aliases: ["agency", "front_desk"], url: "agency" }];
manifest.actions.agentTools = ["search_properties", "read_property", "compare_properties", "match_brief"];
write("agent-manifest.json", `${JSON.stringify(manifest, null, 2)}\n`);
write("links.json", `${JSON.stringify({ version: 1, networks: { agency: {} } }, null, 2)}\n`);
write("_headers", readFileSync(join(root, "site/_headers"), "utf8").replace(/\/droveway\./g, "/agency.").replace(/# No other site may put[\s\S]*?\n\/\*\n/, "# No other site may put the page in a frame. bridge/ stays frameable on purpose.\n/\n  Content-Security-Policy: frame-ancestors 'none'\n\n/*\n"));
execFileSync(process.execPath, [builder, join(target, "agency.hocon"), "--manifest", join(target, "agent-manifest.json"), "--runtime", join(root, "site/runtime")], { stdio: "inherit" });
console.log(`\n${records.length} properties written to ${out}.\nLook at it with:\n  npm start -- --site "${out}"`);
