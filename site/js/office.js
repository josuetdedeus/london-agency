// Mounts the assistant in the page's own panel. The official runtime does the work and is
// not changed. Without a visitor's key, a reading clerk stands in for the model, inside
// the same runtime, so the network's instructions, tools and confirmations still apply.
import { looksPrivate } from "./brief.js";
import { askToConfirm, VIEWING_WORDS, viewingDetails } from "./confirm-dialog.js";
import { el, picture } from "./dom.js";
import { ReadingClerk } from "./reader.js";
import { state } from "./state.js";

const GREETING = "Ask about any of the twenty houses, or two of them together. I read from their records and say so when a record is silent. This is a demonstration, and the houses are not for sale.";
const NOTES = {
  clerk: "Answers come from the houses’ records, on this device. Nothing is sent.",
  kept: "That stayed on this device. No AI is connected, so nothing you typed was sent. It will be gone when you leave the page.",
  key: "Using your own AI model. What you type here goes to your provider, with the public records it reads.",
};

export class Office {
  constructor(panel) {
    this.panel = panel;
    this.note = panel.querySelector("[data-office-note]");
    this.warn = panel.querySelector("[data-office-warn]");
    panel.querySelector("[data-close-office]").addEventListener("click", () => this.close());
    panel.addEventListener("keydown", event => {
      if (event.key === "Escape" && !this.warn.hidden) {
        this.warn.querySelector("button")?.click();
      } else if (event.key === "Escape") {
        this.close();
      } else if (event.key === "Tab") {
        this.keepFocus(event);
      }
    });
  }

  /** The panel covers part of the page, so the Tab key goes round inside it. Escape leaves. */
  keepFocus(event) {
    const within = this.warn.hidden ? this.panel : this.warn;
    const stops = [...within.querySelectorAll("a[href], button, input, select, textarea, summary, [tabindex='0']")].filter(item => !item.disabled && item.checkVisibility?.({ visibilityProperty: true }) !== false && item.getClientRects().length);
    const [first, last] = [stops[0], stops.at(-1)];
    if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  }

  /** On a phone the panel is the whole window, so nothing behind it can be reached. */
  cover(on) {
    document.querySelectorAll("body > .skip, body > .top, body > .rail, body > .ending, body > main").forEach(part => { part.inert = on && innerWidth <= 860; });
  }

  /** Start the runtime. Safe to call often: it starts once. */
  start() {
    this.starting ??= this.boot().catch(error => {
      this.note.textContent = "The assistant could not load. Everything else on the page still works.";
      console.error("Assistant startup failed", error);
      return null;
    });
    return this.starting;
  }

  async boot() {
    await state.load();
    const base = new URL("/", location.href).href;
    const { boot } = await import("../runtime/index.js");
    const { engine } = await boot("#agent-app", { originUrl: base, sandboxWorkerUrl: new URL("/runtime/sandbox-worker.js", base).href });
    this.engine = engine;
    this.review = engine.onActionConfirm;
    engine.onActionConfirm = items => this.confirm(items);
    this.clerk = !engine.mockLLM && !engine.publisherFundedLLM && (!engine.byokKey || engine.byokKey === "demo");
    if (this.clerk) {
      engine.mockLLM = true;
      engine.top.llm = new ReadingClerk({ houses: state.houses, today: () => state.agency.viewingDays().today, current: () => state.current(), trace: engine.trace ?? engine.top.trace, base, checkDay: date => state.agency.checkDay(date) });
    } else {
      this.watch(engine);
    }
    if (this.clerk) {
      // The runtime opens its key form when there is no key. This page can answer without one.
      this.panel.querySelectorAll(".office-key, .office-key details").forEach(details => { details.open = false; });
    }
    this.panel.dataset.mode = this.clerk ? "clerk" : "key";
    this.note.textContent = this.clerk ? NOTES.clerk : NOTES.key;
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = GREETING;
    }
    const input = document.querySelector("#ns-input");
    input.setAttribute("aria-label", "Your question");
    const invite = () => {
      if (/^Type a request/.test(input.placeholder)) input.placeholder = "Ask about a house";
    };
    new MutationObserver(invite).observe(input, { attributes: true, attributeFilter: ["placeholder"] });
    invite();
    input.maxLength = 2000;
    const messages = document.querySelector("#ns-msgs");
    messages.setAttribute("role", "log");
    messages.setAttribute("aria-label", "Conversation");
    messages.tabIndex = 0;
    this.dress(messages);
    this.guard(input);
    this.suggest();
    return engine;
  }

  /** Put a picture beside each house in an answer, and keep the question in sight above a long one. */
  dress(messages) {
    let wait;
    new MutationObserver(() => {
      clearTimeout(wait);
      wait = setTimeout(() => {
        for (const name of messages.querySelectorAll(".ns-msg.bot p > strong:first-child")) {
          const house = name.parentElement.textContent.startsWith(name.textContent) && !name.parentElement.querySelector(".office-pic") && state.houses.find(one => one.name === name.textContent);
          if (house) name.before(el("a", { class: "office-pic", href: `/houses/${house.id}/`, "aria-label": `Open ${house.name}` }, picture(house.photos[0], 1.9, "360px", [400, 720])));
        }
        const asked = [...messages.querySelectorAll(".ns-msg.user")].at(-1);
        if (asked) messages.scrollTop = Math.min(messages.scrollTop, asked.offsetTop - messages.offsetTop - 8);
      }, 120);
    }).observe(messages, { childList: true, subtree: true });
  }

  /** Before the first question, offer some that this page's record can answer. */
  suggest() {
    const messages = document.querySelector("#ns-msgs");
    if (!messages) {
      return;
    }
    messages.querySelector(".office-start")?.remove();
    if (messages.querySelector(".ns-msg.user")) {
      return;
    }
    const house = state.agency.find(state.current());
    const questions = house ? house.questions.map(question => `About ${house.name}: ${question}`) : ["Which London houses have a garden?", "Which ranches are open to cars all winter?", "Compare Fallow Court and Snowline"];
    messages.append(el("ul", { class: "office-start" }, questions.map(question => el("li", {}, el("button", { type: "button", onclick: () => this.open(question) }, question.replace(/^About [^:]+: /, ""))))));
    this.tidy ??= new MutationObserver(() => {
      if (messages.querySelector(".ns-msg.user")) messages.querySelector(".office-start")?.remove();
    });
    this.tidy.observe(messages, { childList: true });
  }

  /** Stop a private figure at the door. Runs before the runtime's own listeners. */
  guard(input) {
    const check = event => {
      const sending = event.type === "click" ? event.target.closest?.("#ns-send") : event.target === input && event.key === "Enter" && !event.shiftKey && !event.isComposing;
      if (!sending || !input.value.trim()) {
        return;
      }
      if (this.cleared === input.value) {
        this.cleared = null;
        return;
      }
      const found = looksPrivate(input.value, state.brief);
      if (this.clerk) {
        // Nothing can leave the page without a key, so an ordinary question about price goes straight through.
        this.note.textContent = found.length ? NOTES.kept : NOTES.clerk;
        return;
      }
      if (found.length) {
        event.preventDefault();
        event.stopImmediatePropagation();
        this.ask(input, found);
      }
    };
    this.panel.addEventListener("keydown", check, true);
    this.panel.addEventListener("click", check, true);
    // The runtime opens links in a new tab. A link to this site should stay in this one, with its brief.
    this.panel.addEventListener("click", event => {
      const link = event.target.closest("#ns-msgs a[href]");
      if (link?.origin === location.origin) {
        link.removeAttribute("target");
        if (innerWidth <= 860) this.close();
      }
    }, true);
    // Applying a key reloads the page. Come back to the open panel, where the visitor was.
    this.panel.addEventListener("click", event => {
      if (event.target.closest("#ns-apply")) sessionStorage.setItem("office-open", "1");
    }, true);
  }

  /**
   * With a visitor's own key, every message passes here on its way to the model, however it was
   * made: typed, or filled in on a form that the assistant drew. This is the last door.
   */
  watch(engine) {
    const run = engine.runTurn.bind(engine);
    engine.runTurn = async (text, options = {}) => {
      const typed = options.interaction?.values ? Object.entries(options.interaction.values).map(([key, value]) => `${key}: ${value}`).join("\n") : options.interaction ? "" : text;
      const found = this.passed === text ? [] : looksPrivate(typed, state.brief);
      this.passed = null;
      if (found.length && !await new Promise(answer => this.ask(document.querySelector("#ns-input"), found, answer))) {
        return { text: "From this page: that was not sent. Nobody has read it.", turnId: crypto.randomUUID() };
      }
      return run(text, options);
    };
  }

  /** Ask before something private is sent. With an answer to give, the message waits for it. */
  ask(input, found, answer = null) {
    const done = then => {
      this.warn.hidden = true;
      this.warn.replaceChildren();
      input.focus();
      then?.();
    };
    this.warn.replaceChildren(
      el("h3", { id: "warn-title" }, "That looks private"),
      el("p", { id: "warn-text" }, `Your message mentions ${found.slice(0, 3).map(part => `“${part}”`).join(", ")}. It would go to the AI provider you chose. Find your house can use it without anyone reading it.`),
      el("p", { class: "warn-buttons" },
        el("button", { type: "button", onclick: () => done(() => answer?.(false)) }, answer ? "Do not send it" : "Go back and edit"),
        el("a", { href: "/find/", onclick: () => done(() => { input.value = ""; answer?.(false); }) }, "Find your house"),
        el("button", { type: "button", class: "plain", onclick: () => done(() => { if (answer) { answer(true); return; } this.passed = input.value.trim(); this.cleared = input.value; document.querySelector("#ns-send").click(); }) }, "Send it anyway")),
    );
    this.warn.hidden = false;
    this.warn.querySelector("button").focus();
  }

  open(question) {
    if (!this.panel.contains(document.activeElement)) this.last = document.activeElement;
    this.panel.hidden = false;
    document.documentElement.classList.add("office-open");
    this.cover(true);
    requestAnimationFrame(() => this.panel.classList.add("on"));
    this.start().then(engine => {
      const input = document.querySelector("#ns-input");
      if (!engine || !input) {
        return;
      }
      this.suggest();
      if (question) {
        input.value = question;
        document.querySelector("#ns-send").click();
      }
      input.focus({ preventScroll: true });
    });
    document.querySelectorAll('[data-open="office"]').forEach(button => button.setAttribute("aria-expanded", "true"));
  }

  close() {
    this.panel.classList.remove("on");
    document.documentElement.classList.remove("office-open");
    this.cover(false);
    setTimeout(() => {
      if (!this.panel.classList.contains("on")) this.panel.hidden = true;
    }, 450);
    document.querySelectorAll('[data-open="office"]').forEach(button => button.setAttribute("aria-expanded", "false"));
    if (this.last?.isConnected) this.last.focus();
  }

  /**
   * Confirm what cannot be undone. This page's viewing request gets this page's dialog,
   * after the page's own rules have passed it. Anything else gets the runtime's dialog.
   */
  async confirm(items) {
    const own = items.filter(item => item.origin === location.origin && item.action === "request_viewing");
    if (own.length && items.length > 1) {
      throw new Error("Nothing ran. A viewing request needs its own confirmation, so ask for it on its own.");
    }
    if (!own.length) {
      return this.review(items);
    }
    const check = state.agency.checkViewing(items[0].arguments);
    if (!check.ok) {
      throw new Error(check.reason);
    }
    const yes = await askToConfirm({ ...VIEWING_WORDS, details: viewingDetails(check.viewing) });
    if (!yes) {
      // Said by the page, whatever the model goes on to say.
      document.querySelector("#ns-msgs")?.append(el("p", { class: "office-word" }, "From this page: you went back, so nothing was recorded and no viewing was requested."));
    }
    document.querySelector("#ns-input")?.focus();
    return yes;
  }
}
