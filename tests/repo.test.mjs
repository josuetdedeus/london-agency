// The published files: labels, grey boxes, hosting headers, and no keys anywhere in the repo.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = path => readFileSync(new URL(path, root), "utf8");
const manifest = JSON.parse(read("site/agent-manifest.json"));

test("no API key is in any file git tracks or would add", () => {
  const files = execFileSync("git", ["ls-files", "-co", "--exclude-standard", "-z"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
  const key = /\b(?:sk-(?:ant-|or-|proj-)?[A-Za-z0-9_-]{20,}|otk_[A-Za-z0-9_-]{16,}|AIza[\w-]{30,}|gsk_[A-Za-z0-9]{20,}|hf_[A-Za-z0-9]{20,}|xai-[A-Za-z0-9]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_\w{20,}|AKIA[A-Z0-9]{16})|-----BEGIN [A-Z ]*PRIVATE KEY-----/;
  assert.ok(files.length > 50);
  for (const file of files) {
    assert.ok(!/(^|\/)(\.env(\..*)?|\.dev\.vars)$/.test(file), `${file} must not be committed`);
    if (existsSync(new URL(file, root))) {
      assert.ok(!key.test(read(file)), `${file} looks like it holds a key`);
    }
  }
});

test("_headers opens every public agent file to other sites, and nothing else", () => {
  const cors = [];
  let path = null;
  for (const line of read("site/_headers").split("\n")) {
    assert.ok(line.length <= 2000, "Cloudflare allows 2,000 characters a line");
    if (line.startsWith("/")) {
      path = line.trim();
    } else if (line.trim() === "Access-Control-Allow-Origin: *") {
      cors.push(path);
    }
  }
  assert.deepEqual(cors.sort(), [
    "/.well-known/nsdeploy-agent.json", "/.well-known/nsdeploy.json", "/agent-manifest.json",
    "/agent-mcp.json", "/links.json", `/${manifest.networks[0].hocon.replace("./", "")}`,
  ].sort());
  for (const file of cors) {
    JSON.parse(read(`site${file}`));
  }
});

test("photos are grey boxes, with no image files and nothing loaded from other sites", () => {
  assert.match(read("site/styles.css"), /\.photo-placeholder \{[^}]*background: #d1d5db/);
  const html = read("site/index.html");
  assert.ok(!/<img/.test(html));
  assert.ok(!/(src|href)="(https?:)?\/\//.test(html));
  assert.ok(existsSync(new URL("site/404.html", root)), "without 404.html, Pages answers missing files with the home page");
});
