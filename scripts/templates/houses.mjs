// All twenty houses, in their ten pairs: London and England on the left, the West on the right.
// Choosing one side leaves that side alone, each house across the whole page.
import { headline, label, PAIRS, pic } from "./parts.mjs";

// Two pairs meet edge to edge under their own words, so the list has a rest in it.
const SHAPES = ["wide-left", "even", "wide-right", "joined", "wide-left", "wide-right", "joined", "even", "wide-left", "wide-right"];

export function list({ houses }) {
  const card = (id, side, joined) => {
    const house = houses.find(item => item.id === id);
    return `<a class="house" href="/houses/${id}/" data-side="${side}">${pic(house.photos[0], { ratio: 1.3, fill: joined ? [50, 92, 50, 78] : [58, 62, 100, 54], eager: id === PAIRS[0].left })}${label(house)}</a>`;
  };
  return `<h1 class="sr">Houses</h1>
<nav class="sides-pick" aria-label="Choose a side"><a href="/houses/" data-pick="all" aria-current="true">All</a><a href="#london" data-pick="london">London and England</a><a href="#west" data-pick="west">The West</a></nav>
<div class="list" data-list="all">${PAIRS.map((pair, i) => `<div class="list-row ${SHAPES[i]}"${SHAPES[i] === "joined" ? ' data-under="dark" data-clear' : ""}>${card(pair.left, "london", SHAPES[i] === "joined")}${SHAPES[i] === "joined" ? headline(pair.words, "h2", "over") : ""}${card(pair.right, "west", SHAPES[i] === "joined")}</div>`).join("\n")}</div>`;
}
