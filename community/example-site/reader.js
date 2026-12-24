// Stands in for the AI model when a visitor has no key. It is a small set of rules that calls
// the network's own tools, inside the official runtime, and answers from what they return.
// It works with any site whose actions follow this format: one search_, one read_.
const SILENT = "The record does not say";
const STOP = new Set("a about am an and any are at be been by can could do does for from get give has have house how i if in is it its me much my of on one or property read record tell than that the their there they this to was what when where which who will with would you your".split(" "));
// What people call a thing, and the word records use for it.
const SAME = { lift: ["level", "stairs", "access"], elevator: ["level", "access"], wifi: ["broadband", "internet"], internet: ["broadband"], broadband: ["internet"], freehold: ["tenure"], leasehold: ["tenure"], lease: ["tenure"], tax: ["council"], taxes: ["tax"], epc: ["energy"], sewer: ["drainage", "septic"], snow: ["winter"], cars: ["parking"], park: ["parking"], car: ["parking"], heated: ["heating"], heat: ["heating"], flooded: ["flood", "floods"], water: ["creek", "river"], cost: ["price"], costs: ["price"], bears: ["seen", "bear"] };
const plain = text => String(text ?? "").toLowerCase().normalize("NFKD").replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const words = text => plain(text).split(" ").filter(word => word.length > 2 && !STOP.has(word));
const from = item => [item.source, item.date].filter(Boolean).join(", ");
const end = text => /[.!?]$/.test(text) ? text : `${text}.`;

/** The property a message names, if it names one. "The" may be left out. */
export const named = (text, list) => {
  const low = ` ${plain(text)} `;
  return list.filter(item => low.includes(` ${plain(item.name).replace(/^the /, "")} `) || low.includes(` ${plain(item.id)} `)).sort((a, b) => b.name.length - a.name.length);
};

/** One answer from one record. Never a guess: when nothing matches, it says so. */
export function answerFrom(record, question) {
  const who = `${record.name}, ${record.place}. ${record.status ?? record.label}.`;
  const against = Array.isArray(record.worthKnowing) ? record.worthKnowing : [];
  const asked = words(question).filter(word => !words(record.name).includes(word));
  if (/wrong|drawback|worth knowing|catch|problem|downside|bad about/i.test(question)) {
    return against.length ? `${who}\n\n${against.map(item => `- ${end(item.text)} (${from(item)})`).join("\n")}` : `${who} No drawback is recorded. That does not mean there is none, so ask the agency.`;
  }
  const wanted = asked.flatMap(word => [word, word.replace(/s$/, ""), ...(SAME[word] ?? [])]);
  const hit = text => words(text).filter(word => wanted.includes(word) || wanted.includes(word.replace(/s$/, ""))).length;
  if (asked.length && asked.every(word => ["price", "cost", "costs", "asking", "money"].includes(word))) return `${who} The price is ${record.price}.`;
  if (wanted.includes("bedroom") && record.bedrooms !== undefined) return `${who} ${record.bedrooms} bedrooms.`;
  if (wanted.includes("tenure") && record.tenure) return `${who} Tenure: ${end(record.tenure)}`;
  // A label that matches is an answer. Words in the text count only when every one is there:
  // "electric panels" says nothing about solar panels.
  const all = text => asked.length > 0 && asked.every(word => [word, word.replace(/s$/, ""), ...(SAME[word] ?? [])].some(form => words(text).some(other => other === form || other.replace(/s$/, "") === form)));
  const facts = (record.facts ?? []).map(fact => ({ fact, score: hit(fact.label) * 3 + (all(`${fact.label} ${fact.value}`) ? 2 : 0) })).filter(({ score }) => score).sort((x, y) => y.score - x.score);
  const warned = against.filter(item => all(item.text)).map(item => ({ item }));
  if (facts.length || warned.length) {
    return [who, facts[0] && `${facts[0].fact.label}: ${end(facts[0].fact.value)} (${from(facts[0].fact)})`, warned[0] && `Worth knowing: ${end(warned[0].item.text)} (${from(warned[0].item)})`].filter(Boolean).join("\n\n");
  }
  if (asked.length) return `${who} ${SILENT}. Ask the agency.`;
  return [who, end(record.summary ?? record.inOneLine ?? ""), `The price is ${record.price}.`, against[0] && `Worth knowing: ${end(against[0].text)} (${from(against[0])})`].filter(Boolean).join("\n\n");
}

export class RecordReader {
  constructor({ trace } = {}) {
    Object.assign(this, { trace, baseUrl: "browser://mock", mock: true, publisherFunded: false, apiKey: "" });
  }

  async chat({ messages, tools, origin, parentSpan, onContentDelta, signal }) {
    signal?.throwIfAborted?.();
    const offered = (tools ?? []).map(tool => tool.function.name);
    const span = this.trace?.start("model_call", { parent: parentSpan, origin, model: "record-reader", mock: true, routerHost: "this page", toolNames: offered });
    const last = messages.findLastIndex(message => message.role === "user");
    const question = String(messages[last]?.content ?? "").slice(0, 2000);
    const earlier = messages.slice(0, last).filter(message => ["user", "assistant"].includes(message.role)).map(message => String(message.content ?? "")).reverse();
    const results = messages.slice(last + 1).filter(message => message.role === "tool").map(message => RecordReader.open(message.content));
    const step = this.next({ question, earlier, results, tool: start => offered.find(name => name.replace(/^website_/, "").startsWith(start)), tools: tools ?? [] });
    const content = step.say ?? "";
    if (content) onContentDelta?.(content);
    const toolCalls = step.tool ? [{ id: `reader_${messages.length}`, type: "function", function: { name: step.tool, arguments: JSON.stringify(step.args) } }] : [];
    const finishReason = step.tool ? "tool_calls" : "stop";
    this.trace?.end(span, { finishReason, contentChars: content.length, toolCalls: toolCalls.map(call => call.function.name), usage: null, mock: true, verifiedReal: false, respModel: "record-reader", routeKind: "record-reader" });
    return { content, model: "record-reader", usage: null, finishReason, toolCalls };
  }

  /** A tool's result. The runtime wraps an action's own result in a receipt. */
  static open(content) {
    try {
      const value = JSON.parse(content);
      return value.result ?? value;
    } catch {
      return { ok: false, reason: String(content) };
    }
  }

  /** The next thing to do: call one tool, or say something. */
  next({ question, earlier, results, tool, tools }) {
    const failed = results.find(result => result.ok === false);
    if (failed) return { say: failed.reason };
    if (/\b(my|private|our) (private )?(brief|budget|ceiling|limit)\b|suits? me|would fit me/i.test(question)) {
      const match = tool("match_");
      if (!match) return { say: "Nobody has told me that, and I cannot look it up. It stays with the visitor." };
      if (!results.length) return { tool: match, args: {} };
      return { say: results[0].matches.length ? `These fit your private brief:\n\n${results[0].matches.map(item => `- ${item.name}. ${item.status}. Worth knowing: ${end(item.drawback)}`).join("\n")}\n\nI was not told your figures.` : "Nothing fits all of your private brief. I was not told your figures." };
    }
    const [search, read] = [tool("search_"), tool("read_")];
    if (!search || !read) return { say: `${SILENT}. This site shares no records with me.` };
    if (!results.length) return { tool: search, args: {} };
    const list = results[0].properties ?? results[0].houses ?? [];
    let about = named(question, list).slice(0, 2);
    if (!about.length && /\b(it|its|there|that one|this one)\b/i.test(question)) about = earlier.map(text => named(text, list)).find(found => found.length)?.slice(0, 1) ?? [];
    if (about.length > results.length - 1) {
      const id = Object.keys(tools.find(item => item.function.name === read).function.parameters.properties)[0];
      return { tool: read, args: { [id]: about[results.length - 1].id } };
    }
    if (about.length) return { say: results.slice(1).map(record => answerFrom(record, about.length > 1 ? question.replace(/\bcompare\b/i, "") : question)).join("\n\n") };
    const wanted = words(question).filter(word => !["properties", "houses", "show", "list", "available", "sale", "all", "got"].includes(word));
    const fits = wanted.length ? list.filter(item => wanted.some(word => plain(JSON.stringify(item)).includes(word.replace(/s$/, "")))) : list;
    if (!fits.length) return { say: `${SILENT}. Name a property and I will read its record: ${list.slice(0, 8).map(item => item.name).join(", ")}.` };
    return { say: `${fits.length} of ${list.length}:\n\n${fits.slice(0, 8).map(item => `- ${item.name}, ${item.place}. ${item.price}. ${item.status ?? item.label}.`).join("\n")}` };
  }
}
