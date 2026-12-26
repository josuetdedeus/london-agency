// The one confirmation for viewing requests. The page's form and the assistant both open
// it, so nothing is recorded until the visitor says yes here.
import { VIEWING_NOTE } from "./agency.js";
import { el } from "./dom.js";

export const VIEWING_WORDS = {
  title: "Request this viewing?",
  sentence: `We will record this request on your page. ${VIEWING_NOTE}`,
  confirm: "Request the viewing",
  decline: "Go back",
};

/** The readable details of a viewing that passed Agency.checkViewing(). */
export const viewingDetails = viewing => ({
  House: `${viewing.house} (${viewing.label})`,
  Day: viewing.day,
  Time: viewing.slot === "morning" ? "Morning" : "Afternoon",
  Name: viewing.name,
  Email: viewing.email,
  ...(viewing.travel && { "Getting there": viewing.travel }),
  ...(viewing.question && { "To ask": viewing.question }),
});

/** Open the dialog. True only when the visitor presses the confirm button. */
export function askToConfirm({ title, sentence, confirm, decline, details = {} }) {
  return new Promise(resolve => {
    // Focus starts on the heading, so a stray Enter confirms nothing.
    const heading = el("h2", { id: "confirm-title", tabindex: "-1", autofocus: true }, title);
    const dialog = el("dialog", { class: "confirm", "aria-labelledby": "confirm-title" }, heading, el("p", {}, sentence),
      el("dl", { class: "pairs" }, Object.entries(details).map(([label, value]) => el("div", {}, el("dt", {}, label), el("dd", {}, String(value))))),
      el("p", { class: "confirm-buttons" },
        el("button", { type: "button", class: "act", onclick: () => dialog.close("confirm") }, confirm),
        el("button", { type: "button", class: "plain", onclick: () => dialog.close("decline") }, decline)));
    dialog.addEventListener("close", () => {
      dialog.remove();
      resolve(dialog.returnValue === "confirm");
    });
    document.body.append(dialog);
    dialog.showModal();
  });
}
