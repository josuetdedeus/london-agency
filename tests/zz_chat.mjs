import "./globals.mjs"; import { read } from "./globals.mjs"; import { readFileSync } from "node:fs";
import { ActionRegistry } from "../site/runtime/actions.js"; import { AgentNetwork } from "../site/runtime/kernel.js"; import { runAgent } from "../site/runtime/runner.js"; import { TraceBus } from "../site/runtime/trace.js";
const { state } = await import("../site/js/state.js"); const { registerActions } = await import("../site/site-actions.js"); const { ReadingClerk } = await import("../site/js/reader.js");
state.agency.now = () => new Date("2026-12-24T12:00:00Z");
state.openRoom = async (h, r) => ({ ok: true, room: { name: r, floor: "Ground", size: "4 x 4", note: "" } });
const manifest = JSON.parse(read("agent-manifest.json")); const network = new AgentNetwork(JSON.parse(read("droveway.network.json")), "droveway"); const registry = new ActionRegistry(); const SCOPE = { base: "http://localhost:4173", network: "droveway" }; registerActions({ register: a => registry.register(SCOPE, a) });
const max = Number(process.argv[3] ?? 260);
for (const block of readFileSync(process.argv[2], "utf8").trim().split(/\n\s*\n/)) {
  const lines = block.split("\n"); let current = null; if (lines[0].startsWith("@")) current = lines.shift().slice(1) || null; const history = [];
  if (lines[0] === "BRIEF") { lines.shift(); state.setBrief({ ceiling: 6000000, wants: ["garden"], reasons: "secret divorce now" }, false); }
  console.log(`\n=== ${current ?? "home"}`);
  for (const line of lines) {
    const ctx = { network, manifest, actions: registry, baseOrigin: SCOPE.base, displayOrigin: "x", trace: new TraceBus(), isTop: true, frontMan: network.findFrontMan(), history, llm: new ReadingClerk({ houses: state.houses, today: () => "2026-12-24", current: () => current, trace: new TraceBus(), base: "http://localhost:4173/", checkDay: d => state.agency.checkDay(d) }), confirmWebsiteActions: async items => { console.log("   CONFIRM", JSON.stringify(items[0].arguments)); return true; } };
    let text; try { text = (await runAgent(ctx, ctx.frontMan, line, null, history)).text; } catch (e) { text = "ERROR " + e.stack; }
    console.log(`> ${line}\n   ${text.replace(/\n+/g, " / ").slice(0, max)}`);
    history.push({ role: "user", content: line }, { role: "assistant", content: text });
  }
}
