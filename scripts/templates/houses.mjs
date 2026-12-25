// All twenty houses, in their ten pairs: London and England on the left, the West on the right.
// Choosing one side leaves that side alone, each house across the whole page.
import { label, PAIRS, pic } from "./parts.mjs";

const SHAPES = ["wide-left", "even", "wide-right"];

export function list({ houses }) {
  const card = (id, side) => {
    const house = houses.find(item => item.id === id);
    return `<a class="house" href="/houses/${id}/" data-side="${side}">${pic(house.photos[0], { ratio: 1.25, sizes: "(max-width: 860px) 100vw, 58vw", eager: id === PAIRS[0].left })}${label(house)}</a>`;
  };
  return `<h1 class="sr">Houses</h1>
<nav class="sides-pick" aria-label="Choose a side"><a href="/houses/" data-pick="all" aria-current="true">All</a><a href="#london" data-pick="london">London and England</a><a href="#west" data-pick="west">The West</a></nav>
<div class="list" data-list="all">${PAIRS.map((pair, i) => `<div class="list-row ${SHAPES[i % 3]}">${card(pair.left, "london")}${card(pair.right, "west")}</div>`).join("\n")}</div>`;
}
