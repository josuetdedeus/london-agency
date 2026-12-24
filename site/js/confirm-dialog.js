// The one confirmation dialog for viewing requests. The page's own form and the assistant
// both open it, so a request is never made without the visitor confirming it here.
import { VIEWING_NOTE } from "./agency.js";

export const VIEWING_WORDS = {
  title: "Request this viewing?",
  sentence: `We will record this viewing request. ${VIEWING_NOTE}`,
  confirm: "Request viewing",
  decline: "Don't request",
};

/** The readable details of a viewing that passed Agency.checkViewing(). */
export function viewingDetails(viewing) {
  return {
    "Home": `${viewing.home} (${viewing.label})`,
    "Day": viewing.day,
    "Time": viewing.slot === "morning" ? "Morning" : "Afternoon",
    "Name": viewing.name,
    "Email": viewing.email,
  };
}

/**
 * Open the dialog and wait for the visitor.
 *
 * :param content: title, sentence, confirm, decline, details by label, and optionally
 *   exact, the technical text of an assistant's call.
 * :return: True only when the visitor presses the confirm button. Escape is a no.
 */
export function askToConfirm(content) {
  return new Promise(resolve => {
    const make = (tag, text) => {
      const node = document.createElement(tag);
      node.textContent = text;
      return node;
    };
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    dialog.setAttribute("aria-labelledby", "assistant-review-title");
    const heading = make("h2", content.title);
    heading.id = "assistant-review-title";
    // Focus starts on the heading, so a stray Enter confirms nothing.
    heading.tabIndex = -1;
    heading.autofocus = true;
    dialog.append(heading, make("p", content.sentence));

    const entries = Object.entries(content.details || {});
    if (entries.length) {
      const list = document.createElement("dl");
      for (const [label, value] of entries) {
        list.append(make("dt", label), make("dd", String(value)));
      }
      dialog.append(list);
    }
    if (content.exact) {
      const technical = document.createElement("details");
      technical.append(make("summary", "Technical details"), make("pre", content.exact));
      // Without readable details, show the exact call instead.
      technical.open = entries.length === 0;
      dialog.append(technical);
    }

    const confirm = make("button", content.confirm);
    confirm.addEventListener("click", () => dialog.close("confirm"));
    const decline = make("button", content.decline);
    decline.className = "assistant-decline";
    decline.addEventListener("click", () => dialog.close("decline"));
    dialog.append(confirm, decline);
    dialog.addEventListener("close", () => {
      dialog.remove();
      resolve(dialog.returnValue === "confirm");
    });
    document.body.append(dialog);
    dialog.showModal();
  });
}
