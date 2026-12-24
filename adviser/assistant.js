// Mounts the official runtime, unchanged. With no key, a small reader stands in for the
// model, here and when an agency's own network is asked, so the whole path can be seen.
import { agencies } from "./agencies.js";
import { named, RecordReader } from "./reader.js";

const LEFT_OUT = /leaves? out|missing|silent|not say|incomplete|complete|what (should|can|do|would) (i|we) ask|questions? (to|should|for)|second reading|read (it |[\w' ]+ )?again|half answer/i;
const list = (title, lines, show) => lines.length ? `${title}\n\n${lines.map(line => `- ${show(line)}`).join("\n")}` : "";

/** Chooses between our own reading and a question to the agency's assistant. */
class AdviserReader extends RecordReader {
  next(turn) {
    const { question, earlier, results, tool } = turn;
    const [houses, read] = [tool("list_houses"), tool("second_reading")];
    // Asked as an agency's own network: read that agency's records.
    if (!read) return super.next(turn);
    if (!results.length) return { tool: houses, args: {} };
    const all = results[0].houses ?? [];
    const found = named(question, all)[0] ?? (/\b(it|its|there|that|this)\b/i.test(question) ? earlier.map(text => named(text, all)[0]).find(Boolean) : null);
    if (!found) return { say: `Name a house and I will read its record, or ask its agency. ${agencies.map(at => `${at.name} has ${all.filter(house => house.agency === at.id).length}`).join(", ")}.` };
    const at = agencies.find(item => item.id === found.agency);
    if (results.length === 1) {
      if (LEFT_OUT.test(question)) return { tool: read, args: { agency: found.agency, houseId: found.id } };
      const about = named(question, all).length ? question : `About ${found.name}: ${question}`;
      return { tool: tool(found.agency), args: { request: about.slice(0, 140) } };
    }
    const answer = results[1];
    if (answer.missing) {
      return { say: [`${answer.name}, ${answer.place}. ${answer.label}. The record answers ${answer.answered.length} of ${answer.questionsAsked} questions in full.`, list("It does not say:", answer.missing, line => line.ask), list("It answers in part:", answer.touchedOn, line => `${line.ask} It says: “${line.recordSays}”`), "The report is on the page, ready to print."].filter(Boolean).join("\n\n") };
    }
    const text = String(answer.text ?? answer.reason ?? "");
    if (/^The user declined/.test(text)) return { say: `Nothing was sent to ${at.name}. You can choose the house at the top of the page and look for the answer in its record.` };
    if (!text || /^(Skipped|Error from)/.test(text)) return { say: `${at.name} did not answer. ${text}` };
    return { say: `${at.name}'s own assistant says:\n\n${text}` };
  }
}

export async function startAssistant(note) {
  const originUrl = new URL("./", location.href).href;
  try {
    const { boot } = await import("./runtime/index.js");
    const { engine } = await boot("#agent-app", { originUrl, sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", originUrl).href });
    const bare = !engine.mockLLM && !engine.publisherFundedLLM && (!engine.byokKey || engine.byokKey === "demo");
    if (bare) {
      const reader = new AdviserReader({ trace: engine.trace });
      engine.mockLLM = true;
      engine.top.llm = reader;
      const reach = engine.resolveRemote.bind(engine);
      engine.resolveRemote = async (...args) => Object.assign(await reach(...args), { llm: reader });
      document.querySelectorAll("#agent-app details").forEach(details => { details.open = false; });
    }
    const consent = engine.onConsent;
    engine.onConsent = async info => {
      const answer = consent(info);
      const card = [...document.querySelectorAll("#ns-msgs .ns-consent")].at(-1);
      const title = card?.querySelector(".ns-consent-title");
      if (title) {
        title.textContent = `May I ask ${info.peerLabel} this?`;
        const where = card.querySelector(".ns-consent-sub");
        if (bare && where) where.textContent = `${info.peerOrigin}. Its instructions and public records are fetched, and the answer is worked out on this device.`;
        card.setAttribute("role", "group");
        card.setAttribute("aria-label", title.textContent);
        title.tabIndex = -1;
        title.focus({ preventScroll: true });
      }
      const decision = await answer;
      document.querySelector("#ns-input")?.focus({ preventScroll: true });
      return decision;
    };
    note.textContent = bare ? "No AI key is set, so a small set of rules answers from the records. Nothing goes to an AI provider." : "Using your own AI model.";
    const messages = document.querySelector("#ns-msgs");
    messages.setAttribute("role", "log");
    messages.setAttribute("aria-label", "Conversation");
    messages.tabIndex = 0;
    const first = messages.querySelector(".ns-msg.bot");
    if (first) first.textContent = "Which house, and what do you want to know?";
    const input = document.querySelector("#ns-input");
    input.setAttribute("aria-label", "Your question");
    input.maxLength = 1000;
    return engine;
  } catch (error) {
    console.error(error);
    note.textContent = "The assistant could not load. The report above still works.";
    return null;
  }
}
