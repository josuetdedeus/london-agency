// House geometry. Both the floor plan and the 3D model are drawn from this one module, so
// they cannot disagree. Everything is in metres: x runs east, y runs south.

export const OUTER = 0.36;
export const INNER = 0.14;
const EPS = 1e-6;
const SIDES = { N: "h", S: "h", W: "v", E: "v" };
const FT2 = 10.7639;

const round = value => Math.round(value * 1000) / 1000;
const box = room => ({ x0: room.at[0], y0: room.at[1], x1: round(room.at[0] + room.size[0]), y1: round(room.at[1] + room.size[1]) });
const overlap = (a0, a1, b0, b1) => [Math.max(a0, b0), Math.min(a1, b1)];
const isOpen = room => room.kind === "outside";
const isFloor = room => room.kind !== "outside" && room.kind !== "void";

/** The line a room's side lies on: which way it runs, where it is, and its two ends. */
function sideOf(room, side) {
  const b = box(room);
  return {
    N: { way: "h", c: b.y0, from: b.x0, to: b.x1 },
    S: { way: "h", c: b.y1, from: b.x0, to: b.x1 },
    W: { way: "v", c: b.x0, from: b.y0, to: b.y1 },
    E: { way: "v", c: b.x1, from: b.y0, to: b.y1 },
  }[side];
}

/** The stretch of wall two rooms share, or null. */
export function sharedWall(a, b) {
  for (const [one, two] of [["N", "S"], ["S", "N"], ["W", "E"], ["E", "W"]]) {
    const p = sideOf(a, one);
    const q = sideOf(b, two);
    const [from, to] = overlap(p.from, p.to, q.from, q.to);
    if (Math.abs(p.c - q.c) < EPS && to - from > EPS) {
      return { way: p.way, c: p.c, from, to };
    }
  }
  return null;
}

function opening(level, spec, type) {
  const rooms = new Map(level.rooms.map(room => [room.id, room]));
  const [first, second, along = 0.5, given] = spec;
  const a = rooms.get(first);
  if (!a) {
    throw new Error(`${level.name}: no room called ${first}`);
  }
  const outside = Object.hasOwn(SIDES, second);
  const wall = outside ? sideOf(a, second) : sharedWall(a, rooms.get(second) ?? { at: [NaN, NaN], size: [0, 0] });
  if (!wall) {
    throw new Error(`${level.name}: ${first} and ${second} share no wall`);
  }
  const width = given ?? (type === "door" ? 0.9 : 1.4);
  const length = wall.to - wall.from;
  if (width > length - 0.1) {
    throw new Error(`${level.name}: the ${type} between ${first} and ${second} is wider than its wall`);
  }
  const start = wall.from + (length - width) * along;
  return { type, way: wall.way, c: wall.c, from: round(start), to: round(start + width), outside, side: second, room: first, other: outside ? null : second, wide: width > 1.3 };
}

/** Every wall of a level, split where rooms meet, with its doors and windows. */
export function layout(level) {
  const lines = new Map();
  for (const room of level.rooms) {
    for (const side of "NSWE") {
      const { way, c, from, to } = sideOf(room, side);
      const key = `${way}${round(c)}`;
      if (!lines.has(key)) {
        lines.set(key, { way, c: round(c), edges: [] });
      }
      lines.get(key).edges.push({ from, to, room, before: side === "S" || side === "E" });
    }
  }
  const openings = [
    ...(level.doors ?? []).map(spec => opening(level, spec, "door")),
    ...(level.windows ?? []).map(spec => opening(level, spec, "window")),
  ];
  const walls = [];
  for (const { way, c, edges } of lines.values()) {
    const cuts = [...new Set(edges.flatMap(edge => [edge.from, edge.to]))].sort((a, b) => a - b);
    let last = null;
    for (let i = 0; i + 1 < cuts.length; i++) {
      const [from, to] = [cuts[i], cuts[i + 1]];
      const touching = edges.filter(edge => edge.from < to - EPS && edge.to > from + EPS);
      const closed = touching.filter(edge => !isOpen(edge.room));
      if (!touching.length) {
        last = null;
        continue;
      }
      const kind = closed.length === 0 ? "rail" : closed.length === 1 ? "outer" : "inner";
      if (last && last.kind === kind && Math.abs(last.to - from) < EPS) {
        last.to = to;
      } else {
        last = { way, c, from, to, kind, openings: [] };
        walls.push(last);
      }
    }
  }
  for (const item of openings) {
    const wall = walls.find(w => w.way === item.way && Math.abs(w.c - item.c) < EPS && w.from <= item.from + EPS && w.to >= item.to - EPS);
    if (!wall || wall.kind === "rail") {
      throw new Error(`${level.name}: the ${item.type} from ${item.room} to ${item.side} is not in one wall`);
    }
    if (item.type === "window" && wall.kind !== "outer") {
      throw new Error(`${level.name}: a window in ${item.room} faces another room`);
    }
    for (const other of wall.openings) {
      if (item.from < other.to + 0.05 && item.to > other.from - 0.05) {
        throw new Error(`${level.name}: two openings overlap on the ${item.side} side of ${item.room}`);
      }
    }
    wall.openings.push(item);
    wall.openings.sort((a, b) => a.from - b.from);
  }
  return walls;
}

/** Where the treads of a stair lie: the largest part of its room that no door opens onto. */
export function flight(room, walls) {
  const [x0, y0] = room.at;
  const [x1, y1] = [x0 + room.size[0], y0 + room.size[1]];
  const doors = [];
  for (const { way, c, openings } of walls) {
    for (const { type, from, to } of openings) {
      const [low, high, near, far] = way === "h" ? [x0, x1, y0, y1] : [y0, y1, x0, x1];
      const atNear = Math.abs(c - near) < EPS;
      if (type === "door" && (atNear || Math.abs(c - far) < EPS) && from > low - EPS && to < high + EPS) {
        doors.push({ way, atNear, from: from - 0.05, to: to + 0.05 });
      }
    }
  }
  let best;
  for (const deep of [0.9, 0.7, 0.5, 0.3]) {
    const kept = doors.map(({ way, atNear, from, to }) => way === "h"
      ? [from, atNear ? y0 : y1 - deep, to, atNear ? y0 + deep : y1]
      : [atNear ? x0 : x1 - deep, from, atNear ? x0 + deep : x1, to]);
    const xs = [x0, x1, ...kept.flatMap(k => [k[0], k[2]])].filter(x => x >= x0 && x <= x1);
    const ys = [y0, y1, ...kept.flatMap(k => [k[1], k[3]])].filter(y => y >= y0 && y <= y1);
    best = [x0, y0, x0, y0];
    for (const a of xs) for (const b of ys) for (const c of xs) for (const d of ys) {
      const clear = c - a > 0.75 && d - b > 0.75 && kept.every(k => k[0] >= c - EPS || k[2] <= a + EPS || k[1] >= d - EPS || k[3] <= b + EPS);
      if (clear && (c - a) * (d - b) > (best[2] - best[0]) * (best[3] - best[1])) best = [a, b, c, d];
    }
    if ((best[2] - best[0]) * (best[3] - best[1]) > roomArea(room) * 0.34) break;
  }
  return best;
}

/** The outside edges of a level: [x0, y0, x1, y1]. */
export function bounds(rooms) {
  const boxes = rooms.map(box);
  return [
    Math.min(...boxes.map(b => b.x0)), Math.min(...boxes.map(b => b.y0)),
    Math.max(...boxes.map(b => b.x1)), Math.max(...boxes.map(b => b.y1)),
  ];
}

export const roomArea = room => room.size[0] * room.size[1];
export const roomsOf = house => house.plan.levels.flatMap(level => level.rooms.map(room => ({ ...room, level: level.name })));

/** Figures worked out from the plan, so no page can state a different number. */
export function measure(house) {
  const rooms = roomsOf(house);
  const inside = rooms.filter(isFloor);
  const metres = Math.round(inside.reduce((sum, room) => sum + roomArea(room), 0));
  return {
    bedrooms: rooms.filter(room => room.kind === "bed").length,
    bathrooms: rooms.filter(room => room.kind === "bath").length,
    floors: house.plan.levels.length,
    squareMetres: metres,
    squareFeet: Math.round(metres * FT2 / 10) * 10,
  };
}

export const feet = metres => {
  const inches = Math.round(metres * 39.3701);
  return `${Math.floor(inches / 12)}′ ${inches % 12}″`;
};
export const roomSize = (room, imperial) => imperial
  ? `${feet(room.size[0])} × ${feet(room.size[1])}`
  : `${room.size[0].toFixed(1)} × ${room.size[1].toFixed(1)} m`;

/** Every fault in a house's plan, as readable sentences. */
export function checkPlan(house) {
  const faults = [];
  const ids = new Set();
  for (const level of house.plan.levels) {
    for (const [i, room] of level.rooms.entries()) {
      if (ids.has(room.id)) {
        faults.push(`${room.id} is used twice`);
      }
      ids.add(room.id);
      const a = box(room);
      for (const other of level.rooms.slice(i + 1)) {
        const b = box(other);
        const [x0, x1] = overlap(a.x0, a.x1, b.x0, b.x1);
        const [y0, y1] = overlap(a.y0, a.y1, b.y0, b.y1);
        if (x1 - x0 > EPS && y1 - y0 > EPS) {
          faults.push(`${level.name}: ${room.id} overlaps ${other.id}`);
        }
      }
    }
    try {
      const walls = layout(level);
      // Every room must be reachable: joined to another room or to the outside by a door.
      const joined = new Set(walls.flatMap(w => w.openings).filter(o => o.type === "door").flatMap(o => [o.room, o.other]));
      for (const room of level.rooms) {
        if (!joined.has(room.id) && isFloor(room)) {
          faults.push(`${level.name}: ${room.id} has no door`);
        }
      }
    } catch (error) {
      faults.push(error.message);
    }
  }
  return faults;
}

const xml = text => String(text).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** Break a room's name into lines that fit its width, at a size that reads on a plan. */
/** Where a room's name sits: the place nearest its middle that no door swings across. */
function settle(room, wide, tall, swings) {
  const middle = [room.at[0] + room.size[0] / 2, room.at[1] + room.size[1] / 2];
  const slack = [Math.max(0, (room.size[0] - wide) / 2 - 0.35), Math.max(0, (room.size[1] - tall) / 2 - 0.35)];
  const near = swings.filter(([x, y, w]) => x > room.at[0] - w && x < room.at[0] + room.size[0] + w && y > room.at[1] - w && y < room.at[1] + room.size[1] + w);
  let best = { cost: Infinity };
  for (let i = -4; i <= 4; i++) {
    for (let j = -4; j <= 4; j++) {
      const at = [middle[0] + (slack[0] * i) / 4, middle[1] + (slack[1] * j) / 4];
      let hits = 0;
      for (let a = -4; a <= 4; a++) {
        for (let b = -2; b <= 2; b++) {
          const [px, py] = [at[0] + (wide * a) / 8, at[1] + (tall * b) / 4];
          hits += near.some(([x, y, w]) => px >= x - 0.1 && py >= y - 0.1 && Math.hypot(px - x, py - y) < w + 0.12);
        }
      }
      const cost = hits * 10 + Math.hypot(at[0] - middle[0], at[1] - middle[1]);
      if (cost < best.cost) best = { cost, at };
    }
  }
  return best.at;
}

function label(room, imperial, most, swings) {
  // A name that will not fit across a passage runs up it.
  if (room.size[0] < most * 5 && room.size[1] > room.size[0] * 1.6 && Math.max(...room.name.split(" ").map(word => word.length)) * most * 0.56 > room.size[0] * 0.86) {
    const [x, y] = [round(room.at[0] + room.size[0] / 2 + most * 0.35), round(room.at[1] + room.size[1] / 2)];
    return `<text x="${x}" y="${y}" transform="rotate(-90 ${x} ${y})" class="plan-name" font-size="${round(Math.min(most, (room.size[1] * 0.9) / (room.name.length * 0.52)))}">${xml(room.name)}</text>`;
  }
  const small = imperial ? 1 : 0.9;
  const longest = Math.max(...room.name.split(" ").map(word => word.length));
  const size = round(Math.min(most, Math.max(0.3, (room.size[0] * 0.86) / (longest * 0.56))));
  const words = room.name.split(" ");
  const fit = Math.max(6, Math.floor((room.size[0] * 0.92) / (size * 0.55)));
  const lines = [];
  for (const word of words) {
    if (lines.length && `${lines.at(-1)} ${word}`.length <= fit) {
      lines[lines.length - 1] += ` ${word}`;
    } else {
      lines.push(word);
    }
  }
  const roomy = room.size[1] > (lines.length + 1.6) * size * 1.2 && room.size[0] > size * 6.4;
  const all = roomy ? [...lines, roomSize(room, imperial)] : lines;
  const [cx, cy] = settle(room, Math.max(...all.map(line => line.length)) * size * 0.5, all.length * size * 1.2, swings);
  const top = cy - ((all.length - 1) * size * 1.2) / 2 + size * 0.35;
  return all.map((line, i) => `<text x="${round(cx)}" y="${round(top + i * size * 1.2)}" class="${i >= lines.length ? "plan-size plan-area" : "plan-name"}" font-size="${i >= lines.length ? round(size * small) : size}">${xml(line)}</text>`).join("");
}

const PAD = 1.1;
const lettering = (width, imperial) => Math.max(imperial ? 0.46 : 0.58, Math.min(0.76, width / 44));

/** How many pixels wide a plan must be drawn for its room names to be readable, near 14px. */
export function planWidth(span, imperial) {
  const width = span + PAD * 2;
  return Math.ceil((width / lettering(width, imperial)) * (imperial ? 14.2 : 13.2));
}

/**
 * One level as an SVG string, in the page's own colours (see .plan in the stylesheets).
 *
 * :param frame: The [x0, y0, x1, y1] to show, so every level lines up, or two houses
 *   compare at one scale.
 */
export function planSvg(house, level, { frame, imperial = false, interactive = false, scale = true } = {}) {
  const all = house.plan.levels.flatMap(item => item.rooms);
  const [x0, y0, x1, y1] = frame ?? bounds(all);
  const pad = PAD;
  const width = x1 - x0 + pad * 2;
  const height = y1 - y0 + pad * 2 + (scale ? 1.4 : 0);
  const size = lettering(width, imperial);
  const out = [];
  const swings = [];
  const walls = layout(level);
  for (const room of level.rooms) {
    const attrs = interactive ? ` data-room="${room.id}"` : "";
    out.push(`<rect class="plan-room plan-${room.kind}"${attrs} x="${room.at[0]}" y="${room.at[1]}" width="${room.size[0]}" height="${room.size[1]}"/>`);
    if (room.kind === "stair") {
      const [ax, ay, bx, by] = flight(room, walls);
      const long = bx - ax > by - ay;
      const length = long ? bx - ax : by - ay;
      const steps = Math.max(3, Math.floor(length / 0.28));
      for (let i = 0; i <= steps; i++) {
        const at = round((long ? ax : ay) + (i * length) / steps);
        out.push(`<path class="plan-step" d="${long ? `M${at} ${round(ay)}V${round(by)}` : `M${round(ax)} ${at}H${round(bx)}`}"/>`);
      }
      out.push(`<path class="plan-step" d="M${round(ax)} ${round(ay)}H${round(bx)}V${round(by)}H${round(ax)}z"/>`);
    }
  }
  for (const wall of walls) {
    const point = (along, off = 0) => wall.way === "h" ? `${round(along)} ${round(wall.c + off)}` : `${round(wall.c + off)} ${round(along)}`;
    if (wall.kind === "rail") {
      out.push(`<path class="plan-rail" d="M${point(wall.from)}L${point(wall.to)}"/>`);
      continue;
    }
    let from = wall.from;
    const solid = to => {
      if (to - from > EPS) {
        out.push(`<path class="plan-wall plan-wall-${wall.kind}" d="M${point(from)}L${point(to)}"/>`);
      }
    };
    for (const item of wall.openings) {
      solid(item.from);
      from = item.to;
      if (item.type === "window") {
        for (const off of [-0.12, 0, 0.12]) {
          out.push(`<path class="plan-window" d="M${point(item.from, off)}L${point(item.to, off)}"/>`);
        }
      } else if (!item.wide) {
        // A door: its leaf, drawn open, and the quarter circle it sweeps.
        const w = item.to - item.from;
        swings.push(wall.way === "h" ? [item.from, wall.c, w] : [wall.c, item.from, w]);
        const sweep = wall.way === "h" ? 0 : 1;
        out.push(`<path class="plan-door" d="M${point(item.from)}L${point(item.from, w)}A${w} ${w} 0 0 ${sweep} ${point(item.to)}"/>`);
      } else {
        out.push(`<path class="plan-door plan-wide" d="M${point(item.from)}L${point(item.to)}"/>`);
      }
    }
    solid(wall.to);
  }
  for (const room of level.rooms) {
    if (room.kind !== "stair" && roomArea(room) > 2.6) {
      out.push(label(room, imperial, size, swings));
    }
  }
  if (scale) {
    const y = y1 + pad + 0.5;
    const narrow = x1 - x0 < 17;
    const slim = x1 - x0 < 9;
    const unit = slim && !imperial ? 1 : (imperial ? 0.3048 * 10 : 5) / (narrow ? 2 : 1);
    const count = slim ? 1 : 2;
    out.push(`<path class="plan-scale" d="M${x0} ${y}h${round(unit * count)}M${x0} ${y - 0.2}v.4M${round(x0 + unit)} ${y - 0.2}v.4M${round(x0 + unit * count)} ${y - 0.2}v.4"/>`);
    out.push(`<text class="plan-size" text-anchor="start" style="text-anchor:start" x="${round(x0 + unit * count + 0.4)}" y="${round(y + 0.2)}" font-size="${round(size * (imperial ? 1 : 0.9))}">${imperial ? (narrow ? "10 ft" : "20 feet") : (slim ? "2 m" : narrow ? "5 m" : "10 metres")}</text>`);
    const nx = x1 - 0.5;
    out.push(`<g transform="translate(${round(nx)} ${round(y)}) rotate(${house.plan.north ?? 0})"><path class="plan-north" d="M0 .5V-.6M-.22 -.25L0 -.6L.22 -.25"/></g><text class="plan-size" x="${round(nx - 0.9)}" y="${round(y + 0.2)}" font-size="${round(size * (imperial ? 1 : 0.9))}">N</text>`);
  }
  const names = level.rooms.filter(room => room.kind !== "stair").map(room => room.name).join(", ");
  return `<svg class="plan" style="--wide:${planWidth(x1 - x0, imperial)}px" viewBox="${round(x0 - pad)} ${round(y0 - pad)} ${round(width)} ${round(height)}" role="img" aria-label="${xml(`${level.name} plan of ${house.name}: ${names}.`)}">${out.join("")}</svg>`;
}
