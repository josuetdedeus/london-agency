// The published files: truthful labels, honest credits, plain words, and no keys.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { checkPlan } from "../site/js/plan.js";

const root = new URL("../", import.meta.url);
const read = path => readFileSync(new URL(path, root), "utf8");
const houses = readdirSync(new URL("data/houses/", root)).map(file => JSON.parse(read(`data/houses/${file}`)));
const { photos } = JSON.parse(read("data/photos.json"));
const pages = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "site"], { cwd: root, encoding: "utf8" }).split("\n").filter(file => file.endsWith(".html") && !file.includes("/bridge/") && existsSync(new URL(file, root)));
const visible = html => html.replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "’").replace(/\s+/g, " ");
const count = text => text.trim().split(/\s+/).length;

test("no API key is in any file git tracks or would add", () => {
  const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "-z"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
  const key = /\b(?:sk-(?:ant-|or-|proj-)?[A-Za-z0-9_-]{20,}|otk_[A-Za-z0-9_-]{16,}|AIza[\w-]{30,}|gsk_[A-Za-z0-9]{20,}|hf_[A-Za-z0-9]{20,}|xai-[A-Za-z0-9]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_\w{20,}|AKIA[A-Z0-9]{16})|-----BEGIN [A-Z ]*PRIVATE KEY-----/;
  for (const file of files) {
    assert.ok(!/(^|\/)(\.env(\..*)?|\.dev\.vars)$/.test(file), `${file} must not be committed`);
    if (existsSync(new URL(file, root)) && !/\.(woff2|webp|jpg|m4a|png)$/.test(file)) {
      assert.ok(!key.test(read(file)), `${file} looks like it holds a key`);
    }
  }
});

test("the pages match the records they were built from", () => {
  execFileSync(process.execPath, ["scripts/pages.mjs", "--check"], { cwd: root });
});

test("twenty houses, each complete, with a plan that closes", () => {
  assert.equal(houses.length, 20);
  for (const house of houses) {
    assert.deepEqual(checkPlan(house), [], house.id);
    const words = count(house.intro);
    assert.ok(words >= 40 && words <= 70, `${house.id}: the introduction has ${words} words`);
    assert.ok(house.worth.length >= 3 && house.questions.length === 3, house.id);
    // Two of The Narrow House's pictures had paintings in them and were taken out.
    assert.ok(house.photos.length >= (house.id === "narrow-house" ? 1 : 3), house.id);
    assert.equal(house.price.currency, house.office === "west" ? "USD" : "GBP");
    assert.ok(house.price.amount >= 3.5e6, "all are multi-million");
    const { lines, due, notCounted } = house.keeping;
    const tax = [...house.facts, ...house.papers].find(item => /^(council|property) tax/i.test(item.label));
    assert.ok(tax.value.includes(lines[0].amount.toLocaleString("en-US")), `${house.id}: the tax is the same in both places`);
    assert.ok(due.length && lines.every(line => line.amount > 0 && line.source && /^20\d\d-\d\d$/.test(line.date)), house.id);
    assert.ok(notCounted || lines.some(line => /^Insurance/.test(line.label)), `${house.id}: insurance is counted, or said to be missing`);
    for (const [, , caption] of house.photos) assert.ok(count(caption) < 14, caption);
    if (house.office === "west") {
      for (const key of ["deeded", "leased", "water", "creek", "elevation", "winter", "town", "airstrip", "hospital", "stock", "fence", "wildlife", "buildings"]) {
        assert.ok(house.facts.some(fact => fact.key === key), `${house.id} has no ${key}`);
      }
    }
    for (const file of [`site/stills/${house.id}.webp`, `site/share/${house.id}.jpg`]) assert.ok(existsSync(new URL(file, root)), file);
  }
});

test("each photograph is used by one house, credited, and loaded from the library itself", () => {
  const used = houses.flatMap(house => house.photos.map(([id]) => id));
  assert.equal(new Set(used).size, used.length, "a photograph appears in two houses");
  for (const [id, photo] of Object.entries(photos)) {
    assert.match(photo.url, /^https:\/\/images\.unsplash\.com\/photo-/, id);
    assert.ok(photo.by && /^https:\/\/unsplash\.com\//.test(photo.credit) && photo.alt, id);
  }
  for (const id of ["1730991568704", "1643233948547"]) assert.ok(!(id in photos), "a picture of somebody's painting is back");
  for (const photo of Object.values(photos)) assert.doesNotMatch(photo.alt, /\b(?:painting|portrait|(?<!-)poster|artwork|framed)\b/i, photo.alt);
  const credits = read("PHOTO_CREDITS.md");
  used.forEach(id => assert.ok(credits.includes(photos[id].url), id));
  for (const file of pages) {
    for (const [tag] of read(file).matchAll(/<img [^>]+>/g)) {
      assert.match(tag, /width="\d+"/, file);
      assert.match(tag, /alt="/, file);
    }
  }
});

test("every page says that it is a demonstration, and nothing runs from another site", () => {
  for (const file of pages) {
    const html = read(file);
    if (/houses\/[a-z-]+\/index/.test(file)) assert.ok(html.includes("Demonstration house, not for sale. Photographs show other real homes."), file);
    assert.match(html, /<a href="\/about\/">[^<]+ is a demonstration\. The houses are not for sale\.<\/a>/, `${file}: the line at the foot`);
    assert.ok(!/<(script|link rel="stylesheet")[^>]+(src|href)="(https?:)?\/\//.test(html), file);
    assert.match(html, /require-trusted-types-for 'script'/);
    assert.equal((html.match(/<h1/g) ?? []).length, 1, file);
  }
});

test("the words are plain", () => {
  const banned = /\b(nestled?|boasts?|boasting|stunning|elevate[sd]?|seamless(ly)?|timeless|curated?|bespoke|unparalleled|oasis|sanctuary|testament|tapestry|discerning|exquisite|meticulously|fluff|luxurious|breathtaking|prestigious|iconic|captivating|sought-after)\b/i;
  const formula = /\bnot (just|only|merely|simply)\b[^.]{0,80}\b(but|it is|it's)\b|\b(it|this)('s| is) not [^.]{1,40}[,;] (it|this)('s| is)\b/i;
  const docs = ["README.md", "RESEARCH.md", "DECISIONS.md", "JUDGE_ANSWERS.md", "MORNING.md", "JUDGING.md", "PHOTO_CREDITS.md", "community/README.md"].filter(file => existsSync(new URL(file, root)));
  for (const file of [...pages, "adviser/index.html", "community/example-site/index.html", ...docs]) {
    const text = file.endsWith(".md") ? read(file) : visible(read(file));
    assert.ok(!text.includes("—"), `${file} has an em dash`);
    if (!file.endsWith(".md")) assert.equal(text.match(banned)?.[0], undefined, file);
    assert.equal(text.match(formula)?.[0], undefined, file);
  }
});

test("_headers opens the public agent files to other sites, and nothing else", () => {
  const cors = [];
  let path = null;
  for (const line of read("site/_headers").split("\n")) {
    if (line.startsWith("/")) path = line.trim();
    else if (line.trim() === "Access-Control-Allow-Origin: *") cors.push(path);
  }
  assert.deepEqual(cors.sort(), ["/.well-known/nsdeploy-agent.json", "/.well-known/nsdeploy.json", "/agent-manifest.json", "/agent-mcp.json", "/homes.network.json", "/links.json"]);
  cors.forEach(file => JSON.parse(read(`site${file}`)));
});

test("a house page is mostly pictures: under sixty words until something is opened", () => {
  for (const house of houses) {
    const html = read(`site/houses/${house.id}/index.html`).match(/<main[\s\S]*<\/main>/)[0];
    const [before, rest] = html.split("<section class=\"parts\"");
    const names = [...rest.matchAll(/<h2 class="part-name"[\s\S]*?<\/h2>/g)].map(([name]) => visible(name)).join(" ");
    const after = rest.slice(rest.lastIndexOf('<div class="house-acts"'));
    const words = visible(`${before} ${names} ${after}`).replace(/[£$][\d,]+/g, "price");
    assert.ok(count(words) < 60, `${house.id}: ${count(words)} words`);
    const good = html.match(/id="part-good-to-know"[\s\S]*?<\/ul>/)[0];
    assert.equal((good.match(/<li>/g) ?? []).length, house.worth.length, `${house.id}: every drawback is under Good to know`);
  }
});

test("the name is set in one place, and nothing of the two old designs is left", () => {
  const { name, descriptor } = JSON.parse(read("settings.json"));
  assert.equal(JSON.parse(read("site/agent-manifest.json")).brand, `${name} ${descriptor}`);
  const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "-z"], { cwd: root, encoding: "utf8" }).split("\0").filter(file => file && existsSync(new URL(file, root)) && !/^site\/runtime|\.(woff2|webp|jpg|m4a|png)$/.test(file));
  const old = new RegExp(["drove" + "way", "private " + "office", "data-" + "take"].join("|"), "i");
  for (const file of files) assert.doesNotMatch(read(file), old, file);
});

test("every old address leads to a page that exists", () => {
  const rules = read("site/_redirects").split("\n").filter(line => line.startsWith("/")).map(line => line.split(" "));
  assert.deepEqual(rules.at(-1), ["/west/*", "/:splat", "301"]);
  for (const [, to] of rules.slice(0, -1)) {
    const [path, id] = to.split("#");
    const html = read(`site${path}index.html`);
    if (id) assert.ok(html.includes(`id="${id}"`), to);
  }
});

test("introductions do not share one shape", () => {
  const all = houses.map(house => house.intro);
  assert.equal(new Set(all.map(intro => intro.split(" ").slice(0, 2).join(" "))).size, all.length, "two introductions start alike");
  for (const intro of all) assert.doesNotMatch(intro, /(?:^|\. )Inside\b/, intro);
  const last = all.map(intro => intro.match(/[^.]+\.$/)[0]);
  const hushed = last.filter(line => /\b(?:hear|quiet|silen\w+|still|hour to cross|last light)\b/.test(line));
  assert.ok(hushed.length <= 2, hushed.join(" / "));
});

test("a photograph with its own crop has that crop at every width", () => {
  const { rect } = photos["1787674860115"];
  assert.equal(rect, "0.42,0.3,0.58,0.62");
  for (const page of ["houses/lodgepole", "houses"]) {
    const asked = read(`site/${page}/index.html`).match(/photo-1787674860115[^" ]*/g);
    assert.ok(asked?.length > 1, page);
    for (const address of asked) assert.match(address, new RegExp(`\\?auto=format&amp;rect=${rect}&amp;w=\\d+&amp;q=75$`));
  }
});

test("the clip with street signs and number plates is gone from every page", () => {
  const films = readFileSync(new URL("../data/films.json", import.meta.url), "utf8");
  const home = readFileSync(new URL("../site/index.html", import.meta.url), "utf8");
  for (const text of [films, home]) assert.ok(!text.includes("3037170"));
  assert.match(home, /data-film="\[\{&quot;large&quot;:&quot;[^&]*3105031/);
});
