// The three things on the information page that can be watched working: what the assistant is
// told, what has left this page, and the door that other sites' assistants use.
import { isEmpty, leaks, told } from "./brief.js";
import { el } from "./dom.js";

const $ = (selector, from) => from.querySelector(selector);
const listed = found => found.map(part => `“${part}”`).join(", ");

/** The very object the assistant would receive, beside a search of it for what is private. */
export function setUpTold(box, state, signal) {
  const show = () => {
    const { brief } = state;
    if (isEmpty(brief)) {
      box.replaceChildren(el("p", {}, "You have not used ", el("a", { href: "/find/" }, "Find your house"), " yet, so there is nothing to tell."));
      return;
    }
    const given = told(brief, state.houses);
    const found = leaks(JSON.stringify(given), brief);
    box.replaceChildren(
      el("p", {}, given.matches?.length ? `Ask is told ${given.matches.length === 1 ? "one name" : `${given.matches.length} names`}: ${given.matches.map(match => match.name).join(", ")}. It also gets one public line about each.` : "Ask is told that no house fits, and nothing about why."),
      el("p", {}, found.length ? `Part of your answers was found in it: ${listed(found)}.` : "Your figure and your notes are not in it."),
      el("details", {}, el("summary", {}, "Read it word for word"), el("pre", { tabindex: "0" }, JSON.stringify(given, null, 1))),
    );
  };
  show();
  state.addEventListener("brief", show, { signal });
}

export function setUpLedger(out, ledger, state, signal) {
  const time = date => date.toLocaleTimeString("en-GB");
  const message = entry => el("li", {}, el("details", {}, el("summary", {}, `${time(entry.at)}. To ${entry.host}. `, entry.found.length ? el("strong", {}, `It contained ${listed(entry.found)}.`) : "Nothing from your answers was found in it."), entry.sent.length ? el("dl", { class: "pairs" }, entry.sent.map(part => el("div", {}, el("dt", {}, part.who), el("dd", {}, part.text)))) : el("p", {}, "It carried no message text.")));
  const show = () => {
    const pictures = [...ledger.images];
    const typed = !isEmpty(state.brief) && ledger.entries.some(entry => leaks(entry.own, state.brief).length);
    out.replaceChildren(...[
      ledger.entries.length ? el("ol", {}, ledger.entries.map(message)) : el("p", {}, "No message has left this page."),
      typed && el("p", { class: "bad" }, "Something you typed in the chat matched your answers. See the messages above."),
      pictures.length && el("p", {}, `Pictures and film: ${pictures.map(([host, count]) => `${count} from ${host}`).join(", ")}. Those hosts can see your internet address and which files were asked for, as with any picture on the web.`),
    ].filter(Boolean));
  };
  show();
  ledger.addEventListener("change", show, { signal });
}

export function setUpKnock(box) {
  const call = $("[data-knock-call]", box);
  const reply = $("[data-knock-reply]", box);
  let turn = 0;
  box.addEventListener("click", async event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const mine = ++turn;
    const { action: name, args } = button.dataset;
    const asked = `${name}(${args === "{}" ? "" : args})`;
    box.querySelectorAll("[data-action]").forEach(item => item.setAttribute("aria-current", String(item === button)));
    call.textContent = `${asked} is on its way.`;
    reply.hidden = true;
    const { ActionBridgeClient } = await import("../runtime/action-transport.js");
    const client = new ActionBridgeClient(new URL("/bridge/action-bridge.html", location.href).href);
    let said;
    let allowed = true;
    try {
      await client.connect();
      said = await client.request("execute", { name, args: JSON.parse(args), requestId: crypto.randomUUID(), slyData: {} });
    } catch (error) {
      allowed = false;
      said = error.message;
    } finally {
      client.dispose();
    }
    if (mine !== turn) return;
    call.textContent = `${asked} ${allowed ? "was answered." : "was refused."}`;
    reply.textContent = allowed ? JSON.stringify(said, null, 2) : said;
    reply.hidden = false;
  });
}

/** The buyer's adviser, when neighbours.json gives its address. "npm start" fills that in. */
export async function setUpSecond(line) {
  const { adviser } = await fetch("/neighbours.json").then(response => response.json()).catch(() => ({}));
  if (!/^https?:\/\//.test(adviser ?? "")) return;
  $("a", line).href = new URL(line.dataset.second ? `#homes/${line.dataset.second}` : "", adviser).href;
  line.hidden = false;
}
