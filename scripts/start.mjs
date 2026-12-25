// Serves site/ on this computer and opens it. Node is all it needs: no install, no build.
//   npm start            opens the browser
//   npm start -- --quiet prints the address only
//   npm start -- --site <folder> serves another folder, such as one made by community/make-site.mjs
// It also starts the buyer's adviser and the kit's example agency, on addresses of their own.
import { spawn } from "node:child_process";
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, resolve as full, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const SITE = join(ROOT, "site");
const types = {
  ".css": "text/css; charset=utf-8", ".hocon": "text/plain; charset=utf-8", ".html": "text/html; charset=utf-8",
  ".jpg": "image/jpeg", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".m4a": "audio/mp4", ".md": "text/markdown; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png", ".svg": "image/svg+xml", ".txt": "text/plain; charset=utf-8", ".webp": "image/webp", ".woff2": "font/woff2",
};

/** The same headers the host sends, read from site/_headers, so both behave alike. */
async function headerRules(site) {
  const rules = [];
  for (const line of (await readFile(join(site, "_headers"), "utf8").catch(() => "")).split("\n")) {
    if (/^\s*(#|$)/.test(line)) continue;
    if (/^\S/.test(line)) rules.push({ path: line.trim(), headers: [] });
    else if (/^\s*!/.test(line)) rules.at(-1)?.headers.push([line.trim().slice(1).trim(), null]);
    else rules.at(-1)?.headers.push(line.trim().match(/^([^:]+):\s*(.*)$/).slice(1));
  }
  return rules.map(rule => ({ ...rule, test: new RegExp(`^${rule.path.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replaceAll("*", ".*")}$`) }));
}

/** Old addresses, read from site/_redirects as the host does. A star keeps whatever it stood for. */
async function movedRules(site) {
  return (await readFile(join(site, "_redirects"), "utf8").catch(() => "")).split("\n").filter(line => line.startsWith("/")).map(line => {
    const [from, to, status] = line.split(/\s+/);
    return { test: new RegExp(`^${from.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\/$/, "/?").replace("*", "(.*)")}$`), to, status: Number(status) };
  });
}

/**
 * Serve one folder. A folder without its own runtime/ borrows the one in site/. "swap" puts
 * the real address in place of the usual one when a neighbour had to take another port, and
 * "extra" answers a path that is not a file.
 */
export async function serve({ port = 4173, host = "127.0.0.1", name = host, site = SITE, swap = {}, extra = {} } = {}) {
  const rules = await headerRules(site);
  const moved = await movedRules(site);
  const hasRuntime = await stat(join(site, "runtime")).then(() => true, () => false);
  const server = createServer(async (request, response) => {
    let path;
    try {
      path = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    } catch {
      response.writeHead(400).end("That address cannot be read.");
      return;
    }
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
      response.writeHead(405).end();
      return;
    }
    if (extra[path]) {
      response.setHeader("Content-Type", "application/json; charset=utf-8");
      response.end(JSON.stringify(extra[path]()));
      return;
    }
    const old = moved.find(rule => rule.test.test(path));
    if (old) {
      // Never "//somewhere": a browser would take that for another computer.
      const to = old.to.replace(":splat", () => old.test.exec(path)[1] ?? "").replace(/^\/+/, "/");
      response.writeHead(old.status, { Location: encodeURI(to) }).end();
      return;
    }
    const folder = path.startsWith("/runtime/") && !hasRuntime ? SITE : site;
    let file = normalize(join(folder, path));
    if (file !== folder && !file.startsWith(folder + sep)) {
      response.writeHead(403).end();
      return;
    }
    for (const rule of rules) {
      if (rule.test.test(path)) {
        rule.headers.forEach(([name, value]) => value === null ? response.removeHeader(name) : response.setHeader(name, value));
      }
    }
    if (request.method === "OPTIONS") {
      response.writeHead(204, { Allow: "GET, HEAD, OPTIONS" }).end();
      return;
    }
    response.setHeader("Cache-Control", "no-cache");
    let status = 200;
    try {
      if ([join(site, "_headers"), join(site, "_redirects")].includes(file)) throw new Error("The host keeps these files to itself");
      if ((await stat(file)).isDirectory()) {
        if (!path.endsWith("/")) {
          response.writeHead(308, { Location: `/${file.slice(folder.length + 1).split(sep).map(encodeURIComponent).join("/")}/` }).end();
          return;
        }
        file = join(file, "index.html");
      }
      await stat(file);
    } catch {
      status = 404;
      file = join(site, "404.html");
    }
    let body = await readFile(file).catch(() => Buffer.from("Page missing"));
    if (extname(file) === ".json" && Object.entries(swap).some(([from, to]) => from !== to)) {
      body = Buffer.from(Object.entries(swap).reduce((text, [from, to]) => text.replaceAll(from, to), body.toString()));
    }
    // Safari will not play a sound file unless it can ask for part of it.
    const range = status === 200 && /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? "");
    response.setHeader("Content-Type", types[extname(file)] ?? "application/octet-stream");
    if (range && Number(range[1]) < body.length && (!range[2] || Number(range[2]) >= Number(range[1]))) {
      const last = Math.min(Number(range[2] || body.length - 1), body.length - 1);
      response.writeHead(206, { "Content-Range": `bytes ${range[1]}-${last}/${body.length}` });
      response.end(body.subarray(Number(range[1]), last + 1));
      return;
    }
    response.writeHead(status);
    response.end(request.method === "HEAD" ? undefined : body);
  });
  // Try the usual port, then the next few, then any free one.
  for (const attempt of [port, port + 1, port + 2, port + 3, 0]) {
    const error = await new Promise(resolve => {
      server.once("error", resolve);
      server.listen(attempt, host, () => { server.removeListener("error", resolve); resolve(null); });
    });
    if (!error) return { server, url: `http://${name}:${server.address().port}/` };
    if (!["EADDRINUSE", "EACCES"].includes(error.code)) throw error;
  }
  throw new Error("No free port was found.");
}

/**
 * The site, and the two small sites that show it being read by others: an agency made by
 * the community kit, and a buyer's adviser. Each has its own address, as it would online.
 */
export async function together({ port = 4173 } = {}) {
  const near = {};
  const [house, kit] = await Promise.all([serve({ port, extra: { "/neighbours.json": () => near } }), serve({ port: port + 8, site: join(ROOT, "community/example-site") })]);
  const swap = { "http://127.0.0.1:4173": house.url.slice(0, -1), "http://127.0.0.1:4181": kit.url.slice(0, -1) };
  // Another host name, so that a key saved on one site is never sent to the other.
  const adviser = await serve({ port: port + 7, name: "localhost", site: join(ROOT, "adviser"), swap });
  near.adviser = adviser.url;
  return { url: house.url, adviser: adviser.url, kit: kit.url, servers: [house.server, kit.server, adviser.server] };
}

function openBrowser(url) {
  const [command, args] = process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
  spawn(command, args, { stdio: "ignore", detached: true }).on("error", () => {}).unref();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const wanted = Number(process.env.PORT);
  const other = process.argv[process.argv.indexOf("--site") + 1];
  const chosen = process.argv.includes("--site") && other ? full(other) : null;
  let url;
  let more = "";
  if (chosen) {
    ({ url } = await serve({ ...(wanted && { port: wanted }), site: chosen }));
  } else {
    const all = await together(wanted ? { port: wanted } : {});
    url = all.url;
    more = `  A buyer's adviser that questions it is at ${all.adviser}\n`;
  }
  console.log(`\n  The site is running at ${url}\n${more}\n  Keep this window open while you look round. Close it to stop.\n`);
  if (!process.argv.includes("--quiet")) openBrowser(url);
}
