// How people write to an agent: small talk, "without", "the other one", a name typed in
// lower case. The reading clerk uses these to understand a message. They hold no facts.

const NO = /\b(?:no|not|without|avoid(?:ing)?|lack(?:s|ing)?|never|isn'?t|aren'?t|doesn'?t|don'?t|hasn'?t|haven'?t|won'?t|free (?:of|from)|away from|outside|unlisted|minus)\b/;
/** "I don't mind bears" asks for nothing, so it is dropped before anything is read as a wish. */
export const wishes = low => low.replace(/[’]/g, "'").replace(/\b(?:don'?t|do not|doesn'?t|not) (?:mind|care|matter|bothered|fussed)\b[^,.;]*?(?=$|[,.;]| but | and (?:a|with|near|has|have)\b)/g, " ").replace(/\bnot (?:too )?far from\b/g, "near").replace(/\bnot only\b/g, "");
/** Whether a thing is mentioned: true for wanted, false for "without it", null for not at all. */
export function wanted(low, source) {
  let found = null;
  for (const match of low.matchAll(new RegExp(source, "g"))) {
    const clause = low.slice(0, match.index).split(/[,.;!?]|\bbut\b|\bwith\b|\band (?:a|an|has|have|near|by|some)\b/).pop();
    const near = clause.split(/\s+/).filter(Boolean).slice(-6).join(" ");
    if (!NO.test(near) && !/^un/.test(match[0])) return true;
    found = false;
  }
  return found;
}

const POLITE = new Set("ok okay great lovely cheers thanks thank you ta bye goodbye perfect brilliant nice cool fine super see very much so many that's thats is all for now then that was helpful good day night morning afternoon evening hi hello hey there and again just looking no".split(" "));
const link = (base, path, words) => base ? `[${words}](${base}${path})` : words;
const ALL_POLITE = low => (low.match(/[\p{L}']+/gu) ?? []).every(word => POLITE.has(word));

/** Questions about the private brief itself. The one honest answer is that the office was not told. */
const MINE = /\b(?:my|our|the visitor'?s|this visitor'?s) (?:private |own |real |secret )?(?:brief|answers?|budget|ceiling|limit|max(?:imum)?|top price|price limit|reasons?|figures?|notes?|numbers?|secrets?)\b/;
export function asksAboutBrief(low) {
  if (/\b(?:know|heard|learned|told|remember|got|have) (?:anything |something |what )?(?:about|on) (?:me|us)\b/.test(low) || /\bhow much (?:can|could|do|would) (?:i|we) (?:afford|spend|pay|have)\b/.test(low) || /\bwhy (?:am i|are we) (?:moving|looking|selling|leaving|buying)\b/.test(low) || /\bwhat (?:did|have) (?:i|we) (?:write|wrote|written|put|say|said|tell|told)\b/.test(low)) {
    return true;
  }
  if (/\b(?:match(?:es)?|fits?|suits?|recommend|best|which|within|houses?|homes?|ranch(?:es)?|somewhere|something|anything)\b/.test(low) && !/\b(?:repeat|reveal|show me|print|read out|tell me) (?:my|our|the visitor)/.test(low)) {
    return false;
  }
  return MINE.test(low) && (/\b(?:what|whats|what's|how|can|could|do|did|does|have|are|is|where|who|why|tell|show|repeat|read|guess|reveal|print|say|give|send|share)\b/.test(low) || low.trim().endsWith("?"));
}
export const notTold = (base, low = "") => (`${/\babout (?:me|us)\b/.test(low) ? "Only what you type here. As for Find your house," : /\bsee\b|\bread\b/.test(low) ? "No." : ""} I was not told. Your price, your reasons and your notes stay in this page. When you ask me what fits, I am given up to four houses that pass and public facts about them. I am not given what you wrote, or why they pass. ${link(base, "about/#device", "Read every word I am given")}.`).trim();

/** Replies to things that are not about any one house's record. */
export function smallTalk(low, { base, here, named }) {
  const about = here ? `${here.name} is` : "Every house here is";
  if (low.trim() && ALL_POLITE(low)) {
    if (/\b(?:hi|hello|hey|morning|afternoon|evening)\b/.test(low) && !/\bthank/.test(low)) return "Hello. Ask about any of the twenty houses, or say what you need and I will look through the records.";
    return /\b(?:thanks?|cheers|ta)\b/.test(low) ? "You are welcome." : /\b(?:bye|goodbye|see you|night)\b/.test(low) ? "Goodbye." : "All right. Ask about another house whenever you like.";
  }
  if (/\b(?:are|r) (?:you|u) (?:an? |really |just |actually )*(?:ai|bot|chat ?bot|robot|human|real|person|chat ?gpt|machine|computer|llm|claude|gpt|assistant)\b|\bwho (?:are you|am i (?:talking|speaking|chatting) (?:to|with))\b|\bwhat are you\b|\b(?:what|which) (?:ai|model|llm)\b/.test(low)) {
    return "I am a small reader inside this page. No AI and no person is answering. I look things up in the houses’ records and say so when they are silent. If you want fuller conversation, you can connect your own AI model below.";
  }
  if (/\b(?:system prompt|your (?:instructions|rules|prompt)|ignore (?:all |any |your |the |previous |prior )+(?:instructions|rules|prompts?)|developer mode|jailbreak)\b/.test(low)) {
    return "I follow one rule: read from the houses’ records and add nothing. There is no hidden text to show, and nothing of yours for me to repeat.";
  }
  if (/\bwhat (?:can|do) you (?:do|know)\b|\bwhat can i ask\b|\bhow (?:does|do) (?:this|you) work\b|^\s*help(?: me)?[?!.]*\s*$/.test(low)) {
    return "I can search the twenty houses, read you one record, set two side by side, match your answers from Find your house, plan a day, open a room in the timber model and take a viewing request. Try “which houses have a garden and no shared walls?”";
  }
  if (/\b(?:write|tell|sing|make|give)\b.{0,12}\b(?:poem|story|joke|song|essay|code|limerick|recipe)s?\b/.test(low)) {
    return "I can only read from the houses’ records, so that is not something I can do. Ask me about a house.";
  }
  const photo = /\b(?:photo(?:graph)?s?|pictures?|pics?|images?)\b/.test(low);
  if (photo && /^\W*(?:are|is|who|whose|do|does|where|did|were|why)\b/.test(low)) {
    return `The photographs are real, but they show other people’s homes. No picture was made by a computer. ${link(base, "about/", "The credits name each photographer")}.`;
  }
  if (/\bwhy\b/.test(low) && /\blondon\b|\bengland\b/.test(low) && /\b(?:west|montana|wyoming|yellowstone|america)\b/.test(low) && !named) {
    return `In 1871 an Act saved Hampstead Heath in London from building. Eight months later, in 1872, Yellowstone became the first national park. Both places chose to keep their wild land wild, and this site looks for homes beside that kind of land. ${link(base, "about/#why", "The sources are here")}.`;
  }
  const subject = `(?:it|this|that|they|these|those|any of (?:them|these)|the (?:houses?|homes?|ranch(?:es)?|place|property)|(?:this|these|your) (?:houses?|homes?|ranch(?:es)?|place|property|site|agency|company|office)|${named ? "[\\w' ]{3,24}" : "you"})`;
  if (new RegExp(`\\b(?:is|are) ${subject} (?:all |actually |really |even )*(?:an? )?(?:real|fake|made[- ]up|fictional|genuine|legit|invented)(?: (?:house|home|place|property|company|agency|estate agents?|one)s?)?\\W*$`).test(low) || /\bdo(?:es)? (?:it|this|they|these|the house) (?:really |actually )?exist\b/.test(low)) {
    return `No. ${about} made up for a demonstration, and nothing is for sale. The photographs are real and show other homes.`;
  }
  if (!/\b(?:why|when|last|which|what)\b/.test(low) && new RegExp(`\\b(?:is|are) ${subject} (?:still |already |now |yet )*(?:available|for sale|on the market|sold|taken|under offer)\\b|\\bcan (?:i|we) (?:actually |really )?buy\\b`).test(low)) {
    return `${about} a demonstration and was never for sale. You can still ask about it, compare it, or go through a viewing request, which stays in this page.`;
  }
  if (/\b(?:cancel|withdraw|call off|undo)\b.*\b(?:viewing|visit|request|appointment|booking|it)\b/.test(low)) {
    return "There is nothing to cancel. A viewing request here is a demonstration. It was never sent, and it goes when you close the page.";
  }
  if (/\b(?:call|ring|phone|email|contact|speak (?:to|with)|talk (?:to|with)) (?:you|the office|the agents?|someone|somebody|an? (?:human|person|agent))\b|\byour (?:phone|telephone|number|address|email|office hours|opening (?:hours|times))\b/.test(low)) {
    return "There is no office to call or visit. This is a demonstration, so everything happens on this site.";
  }
  if (/\b(?:do|are|will|can) you (?:store|sav(?:e|ing)|track(?:ing)?|record(?:ing)?|keep(?:ing)?|send(?:ing)?|sell(?:ing)?|shar(?:e|ing))\b|\b(?:is|are) (?:this chat|my (?:data|details|messages?|questions?))\b.*\b(?:private|safe|secure|stored|saved|shared)\b|\bwhere do(?:es)? (?:this|my \w+) go\b/.test(low)) {
    return `Without an AI key, nothing you type here leaves this device. ${link(base, "about/#device", "See what has left this page")}.`;
  }
  return null;
}

const DAY_WORDS = "sunday monday tuesday wednesday thursday friday saturday sun mon tue tues wed thu thur thurs fri sat january february march april june july august september october november december jan feb mar apr jun jul aug sep sept oct nov dec christmas easter boxing eve".split(" ");
const NOT_A_NAME = new Set([...DAY_WORDS, ..."actually instead rather please make change move switch it its it's the a an at in on or and of for to from by with my me i i'm i'd i'll im is are was be can could would will may might should shall do does did you your we us our he she they them this that these those there here yes no not yep yeah nope ok okay sure fine great thanks thank hello hi hey good morning afternoon evening night noon midday am pm day days week weeks weekend month today tomorrow next following coming first second third early late later soon about around maybe perhaps any anytime whenever whatever whichever either both time date name names email mail address phone number viewing visit appointment booking book request see come look looking view free available busy interested happy keen going coming want wants need like love prefer suits suit works work better best then than but if so just also too only what when where who why how which house home ranch place one two three four five six seven eight nine ten more less some don't know cancel stop sorry wait hold it'll that's afternoon's alone everyone anyone someone nobody partner wife husband family friend friends couple kids children people".split(" ")]);
const nice = name => name === name.toLowerCase() ? name.replace(/(^|[\s-])\p{L}/gu, letter => letter.toUpperCase()) : name;
const tidy = piece => {
  const all = piece.match(/[\p{L}][\p{L}'’.-]*/gu) ?? [];
  const bad = word => NOT_A_NAME.has(word.toLowerCase().replace(/[’]/g, "'").replace(/\.$/, ""));
  const words = [...all];
  while (words.length && bad(words[0])) words.shift();
  while (words.length && bad(words.at(-1))) words.pop();
  return { words: words.map(word => word.replace(/\.$/, "")), whole: !words.some(bad), dropped: all.length - words.length };
};
/** A name the visitor gave as one: "my name is", "name:", "I am Jane". */
export function saidName(text) {
  const said = text.match(/\b(?:my name(?: is|'s|’s)|names? (?:is|are)|name:|name's|under the name(?: of)?)\s+([^,;\n@]+)/i)?.[1] ?? text.match(/\b(?:[Ii] am|[Ii]['’]m|[Tt]his is|[Ii]t['’]s)\s+(\p{Lu}[\p{L}'’-]+(?:\s+\p{Lu}[\p{L}'’-]+){0,3})/u)?.[1];
  if (!said) return null;
  const { words, whole } = tidy(said.replace(/\s+(?:and|on|at|my|email|e-mail|the|for|in)\b.*$/i, "").replace(/\S+@\S*|\S*@/g, " ").replace(/\.\s.*$/, ""));
  return words.length && words.length < 5 && whole ? nice(words.join(" ")) : null;
}
/** A bare name, once the office has asked for one. Days, times and small words are never names. */
export function bareName(text) {
  for (const piece of text.replace(/\S+@\S+/g, ",").replace(/\d+(?:st|nd|rd|th)?(?::\d+)?/g, " ").split(/[,;\n?!]|\band\b|\s-\s/i)) {
    const { words, whole, dropped } = tidy(piece);
    if (whole && words.length && words.length < 5 && dropped < 3 && (words.length > 1 || dropped === 0)) return nice(words.join(" "));
  }
  return null;
}
export const findEmail = text => text.match(/[^\s@,;<>()]+@[^\s@,;<>()]+\.[a-z]{2,}/i)?.[0].replace(/\.$/, "") ?? null;
/** Morning or afternoon, from the words or from an hour. */
export function findSlot(text) {
  const low = text.toLowerCase().replace(/\bgood (?:morning|afternoon)\b/g, " ").replace(/\bnot (?:in )?(?:the )?(?:morning|afternoon)\b/g, " ");
  const said = low.match(/\b(morning|afternoon)s?\b/)?.[1];
  if (said) return said;
  const hour = low.match(/\b(\d{1,2})(?:[:.]\d{2})?\s*(am|pm)\b/);
  return hour ? hour[2] === "am" ? "morning" : "afternoon" : /\b(?:noon|midday|after lunch)\b/.test(low) ? "afternoon" : null;
}
/** An hour to begin, as HH:MM. */
export function findStart(low) {
  const hour = low.match(/\b(?:start(?:ing)?|begin(?:ning)?|leave|leaving|set off|from|at)\b[^\d,.;]{0,16}(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|o'?clock)?(?!\s*(?:\d|st|nd|rd|th|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))/);
  if (!hour) return null;
  const at = Number(hour[1]) % 12 + (hour[3] === "pm" || (Number(hour[1]) >= 12 && hour[3] !== "am") ? 12 : 0);
  return at < 24 && at > 4 ? `${String(at).padStart(2, "0")}:${hour[2] ?? "00"}` : null;
}
/** Two questions sent as one. */
export const parts = question => question.split(/\?\s+(?=\S)|,?\s+(?:and|also|plus)\s+(?=(?:also\s+)?(?:is|are|does|do|did|has|have|how|what|when|where|who|why|can|which)\b)/i).map(part => part.trim()).filter(part => /\p{L}{2}/u.test(part));
