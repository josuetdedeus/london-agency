// One fact from each house's record, drawn. Every mark is counted or measured from the
// record or the plan; where a drawing is only a sketch, its note says so.
import { esc, month, roomsOf } from "./shared.mjs";

const W = 1200;
const count = (n, make) => Array.from({ length: n }, (_, i) => make(i)).join("");
const n = value => Number(value.toFixed(1));
const path = (cls, d) => `<path class="${cls}" d="${d}"/>`;
/** The same scatter every time, so a rebuild changes nothing. */
const scatter = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** Vertical strokes along the width: one for each thing counted. */
const strokes = (total, tall, foot) => path("f-line", count(total, i => `M${n((i + 0.5) * W / total)} ${foot}V${n(foot - tall(i))}`));
const only = (total, test, tall, foot) => path("f-mark", count(total, i => test(i) ? `M${n((i + 0.5) * W / total)} ${foot}V${n(foot - tall(i))}` : ""));
const dayOfYear = (m, d) => Math.round((Date.UTC(2026, m - 1, d) - Date.UTC(2026, 0, 1)) / 864e5);
const word = (x, y, text, end) => `<text class="f-word" x="${x}" y="${y}"${end ? ' text-anchor="end"' : ""}>${text}</text>`;

const DRAWN = {
  "weavers-house": () => ({
    from: "worth:0", title: "Seventy-one stairs, and no lift.", note: "Each mark is one step. A sofa goes in by the first-floor window.",
    height: 470, art: path("f-line", `M0 462${count(71, () => "v-6.4h16.9")}`) + path("f-faint", count(71, i => `M${n((i + 1) * 16.9 - 8)} 462V${n(462 - (i + 1) * 6.4 + 5)}`)) + path("f-mark", `M${n(70 * 16.9)} ${n(462 - 71 * 6.4)}h16.9`),
  }),
  "marsh-rectory": () => {
    const sea = year => year === 1953 || year === 2013;
    const x = year => n((year - 1791 + 0.5) * W / 236);
    return {
      from: "fact:flood", title: "The sea has come up the meadow twice.", note: "One line for each year since the rectory was built in 1791. The long ones are 1953 and 2013. The house itself has never flooded.",
      height: 330, art: path("f-line", count(236, i => sea(1791 + i) ? "" : `M${n((i + 0.5) * W / 236)} 20V110`)) + path("f-mark", `M${x(1953)} 20V300M${x(2013)} 20V300`) + word(0, 150, "1791") + word(x(1953) - 12, 300, "1953", true) + word(x(2013) - 12, 300, "2013", true),
    };
  },
  "fallow-court": () => {
    const warm = [4, 5, 6, 7, 8, 9];
    const pane = i => `M${n(8 + i * 75)} 30h60v210h-60z`;
    return {
      from: "worth:0", title: "In winter the family heats six rooms.", note: "Sixteen rooms, one window for each. The rest are shut.",
      height: 262, art: path("f-glow", warm.map(pane).join("")) + path("f-line", count(16, i => `${pane(i)}M${n(38 + i * 75)} 30v210M${n(8 + i * 75)} 100h60`)),
    };
  },
  "long-library": () => {
    const next = scatter(9001);
    const shelf = `<g id="shelf"><path class="f-line thin" d="${count(450, i => `M${n((i + 0.5) * W / 450)} 20v-${n(11 + next() * 7)}`)}"/><path class="f-faint" d="M0 21h1200"/></g>`;
    return {
      from: "worth:0", title: "Nine thousand books, one line each.", note: "They weigh about eight tonnes. An engineer has asked that no more go on the shelves in the middle.",
      height: 20 * 23, art: shelf + count(19, i => `<use href="#shelf" ${i % 2 ? `transform="translate(1200 ${(i + 1) * 23}) scale(-1 1)"` : `y="${(i + 1) * 23}"`}/>`),
    };
  },
  "tide-house": () => {
    const metre = W / 14;
    const wave = (y, tall) => `M-60 ${y}${count(22, () => `q15 -${tall} 30 0t30 0`)}`;
    return {
      from: "worth:0", title: "Fourteen metres of river wall, and it is yours.", note: "Drawn to scale, brick by brick. A survey in 2025 put repointing within five years at £60,000 to £80,000.",
      height: 330, art: `<defs><clipPath id="wall"><path d="M0 0H1200V318H0z"/></clipPath><pattern id="brick" width="${n(metre * 0.225)}" height="${n(metre * 0.15)}" patternUnits="userSpaceOnUse"><path class="f-faint" d="M0 0H20M0 6.4H20M4 0V6.4M13.6 6.4V12.9"/></pattern></defs><rect width="1200" height="290" y="10" fill="url(#brick)"/>${path("f-line", "M0 10H1200")}<g clip-path="url(#wall)"><g class="f-tide">${path("f-water", `${wave(205, 7)}V460H-60z`)}${path("f-mark", wave(205, 7))}${path("f-line", wave(226, 5))}${path("f-faint", wave(250, 4))}</g></g>`,
    };
  },
  "halter-mews": () => {
    const m = 78;
    const car = (x, y, long, wide) => `M${n(x + 16)} ${n(y)}h${n(long - 34)}q18 0 18 ${n(wide / 2)}t-18 ${n(wide / 2)}h-${n(long - 34)}q-16 0 -16 -${n(wide / 2)}t16 -${n(wide / 2)}zM${n(x + long * 0.3)} ${n(y + wide * 0.12)}q-${n(long * 0.05)} ${n(wide * 0.38)} 0 ${n(wide * 0.76)}h${n(long * 0.4)}q${n(long * 0.07)} -${n(wide * 0.38)} 0 -${n(wide * 0.76)}z`;
    const room = x => `M${x} 8h${7 * m}v${n(4.6 * m)}h-${7 * m}z`;
    return {
      from: "fact:parking", title: "One long car, or two short ones.", note: "The garage, drawn twice from the plan: seven metres by four and a half. The doors are under the sitting room, and you will hear them.",
      height: n(4.6 * m + 18), art: path("f-line", room(4) + room(W - 4 - 7 * m)) + path("f-mark", car(4 + 0.6 * m, 8 + 1.35 * m, 5.6 * m, 1.9 * m) + car(W - 4 - 6.4 * m, 8 + 0.42 * m, 3.7 * m, 1.65 * m) + car(W - 4 - 4.3 * m, 8 + 2.5 * m, 3.7 * m, 1.65 * m)),
    };
  },
  "lantern-house": () => {
    const next = scatter(77);
    const rain = count(340, () => {
      const x = next() * 1290;
      const y = next() * 330;
      const long = 14 + next() * 26;
      const under = x > 395 && x < 835 && y > 88;
      return under || x > 1198 || x < long * 0.4 ? "" : `M${n(x)} ${n(y)}l-${n(long * 0.36)} ${n(long)}`;
    });
    return {
      from: "worth:0", title: "It leaks at one corner, in driving rain.", note: "The owner keeps a bowl on the landing. The lead needs attention within two years.",
      height: 420, art: path("f-faint", rain) + path("f-line", `M390 210L480 96H720L810 210zM390 210V236H810V210${count(5, i => `M${480 + i * 60} 96L${390 + i * 105} 210`)}M435 153H765`) + path("f-mark", "M790 250v18M790 288v18M790 326v18M752 372q4 34 38 34t38 -34zM744 372h92"),
    };
  },
  "sallow-hall": () => ({
    from: "worth:1", title: "It is at its best in the third week of October.", note: "One line for each week of the year. That is when the Boston ivy turns. It is also lifting the gutters on the west side.",
    height: 330, art: strokes(52, i => i === 41 ? 0 : 74, 300) + only(52, i => i === 41, () => 280, 300) + word(0, 326, "January") + word(W, 326, "December", true),
  }),
  "pightle-farm": () => {
    const y = metres => n(400 - metres * 185);
    const people = [1.55, 1.6, 1.65, 1.7, 1.75, 1.8, 1.85, 1.9, 1.95];
    const one = (tall, i) => {
      const x = 100 + i * 125;
      return `M${x} 400V${n(y(tall) + 24)}M${n(x - 12)} ${n(y(tall) + 12)}a12 12 0 1 0 24 0a12 12 0 1 0 -24 0`;
    };
    return {
      from: "worth:0", title: "The lowest beam is 1.78 metres from the floor.", note: "It crosses the door from the lobby to the old hall. The marks are nine people, from 1.55 to 1.95 metres tall. Four of them have to duck.",
      height: 412, art: `<rect class="f-wood" x="0" y="0" width="1200" height="${y(1.78)}"/>${path("f-line", `M0 ${y(1.78)}H1200M0 400H1200${people.map((tall, i) => tall < 1.78 ? one(tall, i) : "").join("")}`)}${path("f-mark", people.map((tall, i) => tall < 1.78 ? "" : one(tall, i)).join(""))}`,
    };
  },
  "narrow-house": () => {
    const wide = W / 11;
    const m = wide / 5.2;
    const front = i => `M${n(i * wide)} 380V${n(380 - 14 * m)}h${n(wide)}V380`;
    const windows = i => count(4, floor => count(2, w => `M${n(i * wide + m * (0.8 + w * 2.3))} ${n(380 - m * (13 - floor * 2.75))}h${n(m * 1.2)}v${n(m * (floor === 0 ? 1.2 : 1.75))}h-${n(m * 1.2)}z`)) + `M${n(i * wide + m * 0.8)} 380v-${n(m * 2.3)}h${n(m)}v${n(m * 2.3)}M${n(i * wide + m * 3.1)} ${n(380 - m * 0.7)}v-${n(m * 1.4)}h${n(m * 1.2)}v${n(m * 1.4)}z`;
    return {
      from: "fact:width", title: "Five metres and twenty centimetres, side to side.", note: "One of a row of eleven, drawn to one scale. Inside, nothing is wider than 4.8 metres.",
      height: 390, art: `<rect class="f-glow" x="${n(3 * wide)}" y="${n(380 - 14 * m)}" width="${n(wide)}" height="${n(14 * m)}"/>${path("f-line", `M0 380H1200${count(11, front)}`)}${path("f-faint", count(11, i => i === 3 ? "" : windows(i)))}${path("f-cut", windows(3))}`,
    };
  },

  "hard-winter": () => {
    const calving = i => i >= dayOfYear(3, 1) && i <= dayOfYear(3, 31);
    return {
      from: "worth:0", title: "Someone, every day of the year.", note: "One line for each day. Two people live on the place. In March, when the calves come, it takes four.",
      height: 300, art: strokes(365, i => calving(i) ? 0 : 130, 270) + only(365, calving, () => 260, 270) + word(0, 296, "January") + word(W, 296, "December", true),
    };
  },
  "dark-timber": () => {
    const next = scatter(1988);
    const metre = 7.4;
    const trees = { kept: "", cut: "" };
    for (let i = 0; i < 900; i += 1) {
      const x = next() * W;
      const y = next() * 520;
      const far = Math.hypot(x - 600, y - 260) / metre;
      if (far > 18.6) {
        trees[far < 30.5 ? "cut" : "kept"] += `M${n(x)} ${n(y - 13)}l6 15h-12z`;
      }
    }
    return {
      from: "worth:0", title: "The fire district asked for a hundred feet of clearing. Sixty are done.", note: "The house is in the middle. The trees inside the ring are still standing, and the fire crews would like them gone.",
      height: 520, art: path("f-line", trees.kept) + path("f-mark", trees.cut) + `<circle class="f-dash" cx="600" cy="260" r="${30.5 * metre}"/><rect class="f-lit" x="548" y="236" width="104" height="48"/>`,
    };
  },
  snowline: () => ({
    from: "worth:0", title: "Sixty-one mornings.", note: "How often the last mile was ploughed last winter. The caretaker usually has it open by eight.",
    height: 170, art: path("f-bold", count(12, g => count(4, i => `M${n(12 + g * 97 + i * 18)} 20v130`)) + `M${n(12 + 12 * 97)} 20v130`) + path("f-bold mark", count(12, g => `M${n(g * 97 - 2)} 124l84 -78`)),
  }),
  "small-hours": () => {
    const mile = (W - 40) / 41;
    return {
      from: "worth:0", title: "Forty-one miles to town. In winter the last five are by snowmobile.", note: "One mark for each mile. From December to April you leave the car and go on by snowmobile, with your groceries.",
      height: 150, art: path("f-line", `M0 100H${n(36 * mile)}${count(37, i => `M${n(i * mile)} 100v-${i % 5 ? 16 : 34}`)}`) + path("f-mark dashed", `M${n(36 * mile)} 100H${n(41 * mile)}`) + `<rect class="f-lit" x="${W - 34}" y="70" width="30" height="30"/>` + word(0, 138, "Pinedale") + word(n(36 * mile), 138, "Where the plough stops", true),
    };
  },
  "old-place": () => {
    const log = (i, x, long) => `M${n(x)} ${n(12 + i * 34)}h${n(long)}a10 15 0 0 1 0 30h-${n(long)}a10 15 0 0 1 0 -30`;
    const next = scatter(1908);
    const grain = i => count(26, () => { const x = 40 + next() * 1080; return `M${n(x)} ${n(18 + i * 34 + next() * 20)}h${n(20 + next() * 60)}`; });
    return {
      from: "worth:0", title: "The bottom two logs are soft.", note: "The north wall, course by course. A log builder quoted $48,000 to replace them. The number of courses is a sketch; the quotation is on file.",
      height: 360, art: path("f-line", count(8, i => log(i, i % 2 ? 26 : 12, i % 2 ? 1148 : 1176))) + path("f-faint", count(8, grain)) + path("f-glow", log(8, 12, 1176) + log(9, 26, 1148)) + path("f-cut", grain(8) + grain(9)),
    };
  },
  "lame-horse": house => {
    const deck = roomsOf(house).find(room => room.id === "deck").size[0];
    const steps = Math.round(deck / 0.71);
    const print = (x, y) => `M${n(x)} ${y}c0 -9 14 -13 30 -11s30 4 30 11s-14 10 -30 9s-30 0 -30 -9zM${n(x - 24)} ${y}c0 -7 4 -10 10 -10s8 4 8 10s-2 10 -8 10s-10 -4 -10 -10z`;
    return {
      from: "worth:0", title: `${["", "", "", "", "", "", "Six", "Seven", "Eight", "Nine", "Ten"][steps]} steps to bed, all of them outdoors.`, note: `The deck is ${Math.round(deck * 3.281)} feet across, between the stove and the cabins. In February the boards are icy.`,
      height: 260, art: path("f-faint", count(12, i => `M0 ${8 + i * 22}H1200`)) + path("f-glow", count(steps, i => print(60 + i * (1090 / steps), i % 2 ? 176 : 86))),
    };
  },
  cottonwood: () => {
    const old = "M0 210C200 120 330 130 470 190S760 280 900 200S1100 110 1200 140";
    const now = "M0 210C200 120 300 150 440 250S780 372 920 230S1100 110 1200 140";
    return {
      from: "worth:0", title: "The river moves.", note: "The broken line is where the bank stood before the high water of 2023. It took about two acres of the lower pasture. The curve is a sketch. The two acres are in the record.",
      height: 380, art: `<defs><pattern id="gone" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(48)"><path class="f-mark" d="M0 0V9"/></pattern></defs><path style="fill:url(#gone)" d="${old}L1200 140C1100 110 1060 90 920 230S580 350 440 250S200 120 0 210z"/>${path("f-line", count(7, i => `M0 ${210 - (i + 1) * 21}C200 ${120 - (i + 1) * 21} ${330 - i * 2} ${130 - (i + 1) * 19} 470 ${190 - (i + 1) * 20}S760 ${280 - (i + 1) * 22} 900 ${200 - (i + 1) * 20}S1100 ${110 - (i + 1) * 17} 1200 ${140 - (i + 1) * 18}`))}${path("f-mark dashed", old)}${path("f-bold", now)}`,
    };
  },
  lodgepole: () => {
    const shut = i => i >= dayOfYear(12, 15) || i <= dayOfYear(4, 15);
    const tick = (i, from, to) => { const a = (i / 365) * Math.PI * 2 - Math.PI / 2; return `M${n(600 + Math.cos(a) * from)} ${n(280 + Math.sin(a) * from)}L${n(600 + Math.cos(a) * to)} ${n(280 + Math.sin(a) * to)}`; };
    return {
      from: "worth:0", title: "For four months no car can reach it.", note: "One mark for each day, with New Year at the top. On the long ones no car can reach the lodge.",
      height: 560, art: path("f-line", count(365, i => shut(i) ? "" : tick(i, 236, 270))) + path("f-mark", count(365, i => shut(i) ? tick(i, 90, 270) : "")) + `<rect class="f-lit" x="582" y="268" width="36" height="24"/>`,
    };
  },
  "timber-section": () => {
    const [top, floor, half] = [16, 340, 330];
    const side = y => half * (y - top) / (470 - top);
    const at = side(floor);
    return {
      from: "worth:2", title: "Upstairs, you can stand up in the middle two-thirds.", note: "The house from the gable end. The lines show where a person can stand.",
      height: 484, art: path("f-mark", count(33, i => { const x = 600 - (at * 2) / 3 + (i * (at * 4) / 3) / 32; return `M${n(x)} ${floor}V${floor - 104}`; })) + path("f-bold", `M600 ${top}L${600 - half - 12} 478M600 ${top}L${600 + half + 12} 478M${n(600 - at)} ${floor}H${n(600 + at)}`) + path("f-line", "M0 478H1200"),
    };
  },
  "sage-flat": () => {
    const cell = W / 39;
    const square = i => `M${n((i % 39) * cell + 2)} ${n(Math.floor(i / 39) * cell + 2)}h${n(cell - 5)}v${n(cell - 5)}h-${n(cell - 5)}z`;
    return {
      from: "worth:0", title: "On 270 of these 312 acres, nothing new can be built.", note: "One square for each acre. The easement is permanent. It binds you, and whoever comes after you.",
      height: n(8 * cell), art: path("f-line", count(270, square)) + path("f-glow", count(42, i => square(i + 270))),
    };
  },
};

/** The drawing for a house, with the sentence it proves and where the fact came from. */
export function figure(house) {
  const { from, title, note, height, art } = DRAWN[house.id](house);
  const [kind, key] = (from ?? "").split(":");
  const item = kind === "worth" ? house.worth[Number(key)] : kind === "fact" ? house.facts.find(one => one.key === key) : null;
  return `<section class="drawn" aria-labelledby="drawn-title"><h2 id="drawn-title">${esc(title)}</h2>
<div class="drawn-art" data-draw><svg viewBox="0 0 ${W} ${height}" aria-hidden="true" focusable="false">${art}</svg></div>
<p class="drawn-note">${esc(note)}${item ? ` <span class="source">${esc(item.source)}, ${month(item.date)}</span>` : ""}</p></section>`;
}

/* The empty pages have a drawing each, in the same line. */
const loose = (cls, height, art) => `<div class="drawn-art loose ${cls}" aria-hidden="true"><svg viewBox="0 0 ${W} ${height}" focusable="false">${art}</svg></div>`;
const leaf = (x, wide) => `M${x} 20h${wide}v330h-${wide}z`;
const ruled = (x, wide, rows, skip = () => false) => count(rows, i => skip(i) ? "" : `M${x + 40} ${70 + i * 28}h${wide - 80}`);
/** An open book with nothing written in it. */
export const blankLeaves = loose("blank-leaves", 362, path("f-line", `${leaf(120, 480)}${leaf(600, 480)}M108 28v334h984V28`) + path("f-faint", ruled(120, 480, 10) + ruled(600, 480, 10)));
/** The same book, with the right-hand page torn out along the gutter. */
export const tornLeaf = loose("torn-leaf", 362, path("f-line", `${leaf(120, 480)}M108 28v334h984V28M600 350h480`) + path("f-faint", ruled(120, 480, 10)) + path("f-mark", `M600 20l22 14l-9 21l24 18l-13 26l20 17l-22 24l16 22l-18 25l23 20l-15 27l18 19l-20 26l14 22l-19 24l12 25H600`));
/** A road between two fences that stops short of the hills. */
export const roadEnds = loose("road-ends", 330, path("f-line", "M0 120C160 96 250 70 380 84S560 40 700 62S900 104 1010 84S1130 92 1200 100M0 124H1200")
  + path("f-faint", count(26, i => { const near = i / 25; const y = 134 + near ** 2 * 190; return `M${n(560 - near ** 2 * 520)} ${n(y)}v-${n(5 + near ** 2 * 60)}M${n(650 + near ** 2 * 520)} ${n(y)}v-${n(5 + near ** 2 * 60)}`; }))
  + path("f-mark", "M596 206L420 330M622 206L800 330M590 206h38"));
/** A long fence with the gate open and nothing behind it. */
export const openGate = loose("open-gate", 240, path("f-line", `${count(16, i => i === 9 ? "" : `M${20 + i * 77} 60v170`)}M0 96H640M0 136H640M0 176H640M790 96H1200M790 136H1200M790 176H1200`) + path("f-mark", "M636 60v170M636 84l96 -46v150l-96 34M636 118l96 -40M636 152l96 -36M636 186l96 -34") + path("f-faint", "M0 230H1200"));
