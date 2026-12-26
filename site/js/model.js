// The timber model of a house, built from the same plan data as the floor plan. One oak
// tone, one moss tone, on a charred plinth.
import {
  ACESFilmicToneMapping, CanvasTexture, Color, ConeGeometry, CylinderGeometry, DirectionalLight,
  Group, HemisphereLight, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PointLight, Quaternion,
  Raycaster, RepeatWrapping, Scene, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from "../vendor/three.js";
import { bounds, flight, layout, OUTER, INNER, roomsOf } from "./plan.js";
import { sheet, Solid } from "./solids.js";

const LIGHT = {
  dusk: { key: "#ffd2ae", keyPower: 2.3, dome: "#8fa3b8", domePower: 1.5, sky: "#8296a8", ground: "#3a2f26", fill: 0.85, glow: 1.5, sun: [-0.74, 0.5, 0.5], round: 0.8 },
  day: { key: "#fff0e0", keyPower: 2.5, dome: "#c3ced8", domePower: 1.5, sky: "#b9c6d2", ground: "#4a4038", fill: 0.8, glow: 0.1, sun: [-0.45, 0.9, 0.5], round: 0.8 },
  night: { key: "#9db7d8", keyPower: 1.25, dome: "#5a7494", domePower: 1.0, sky: "#4b6280", ground: "#1a1511", fill: 0.6, glow: 2.6, sun: [0.5, 0.75, -0.3], round: 0.8 },
};
// The sun is four lamps a little apart, and the sky is five from all round. Their shadow
// maps are drawn once, so soft shadows cost nothing while the model turns.
const SUN = [[0, 0], [0.09, 0.05], [-0.07, 0.08], [0.04, -0.09]];
const DOME = [[0.1, 1, 0.1], [0.8, 0.75, 0.5], [-0.8, 0.75, -0.6], [0.6, 0.8, -0.8], [-0.5, 0.8, 0.8]];

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** A repeatable stand-in for chance, so a model looks the same on every visit. */
function seeded(text) {
  let state = [...text].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/** Straight timber grain, drawn once. */
function grain() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const pen = canvas.getContext("2d");
  pen.fillStyle = "#ffffff";
  pen.fillRect(0, 0, size, size);
  const next = seeded("oak");
  for (let i = 0; i < 520; i++) {
    const y = next() * size;
    const dark = next();
    pen.strokeStyle = `rgba(70,52,34,${0.03 + dark * 0.1})`;
    pen.lineWidth = 0.4 + next() * 1.6;
    pen.beginPath();
    pen.moveTo(0, y);
    const bend = (next() - 0.5) * 7;
    pen.bezierCurveTo(size * 0.33, y + bend, size * 0.66, y - bend, size, y);
    pen.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function distanceToLine(x, y, points) {
  let best = Infinity;
  for (let i = 0; i + 1 < points.length; i++) {
    const [[ax, ay], [bx, by]] = [points[i], points[i + 1]];
    const t = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1);
    best = Math.min(best, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)));
  }
  return best;
}
/** Round off a drawn line, so creeks bend like creeks. */
function curve(points, times = 3) {
  let out = points;
  for (let n = 0; n < times; n++) {
    const next = [out[0]];
    for (let i = 0; i + 1 < out.length; i++) {
      const [[ax, ay], [bx, by]] = [out[i], out[i + 1]];
      next.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
    }
    next.push(out.at(-1));
    out = next;
  }
  return out;
}
const outsideBox = (x, y, [x0, y0, x1, y1]) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1));

/** Puts a house's timber on a scene. No DOM events here, so stills can use it too. */
export class HouseModel {
  constructor(house) {
    this.house = house;
    this.group = new Group();
    this.levels = [];
    this.rooms = new Map();
    const { site } = house.plan;
    this.centre = site.centre;
    this.group.position.set(-this.centre[0], 0, -this.centre[1]);
    this.oak = new MeshStandardMaterial({ color: "#a58a68", roughness: 0.78, map: grain() });
    this.floorOak = new MeshStandardMaterial({ color: "#8a7050", roughness: 0.82, map: this.oak.map });
    this.moss = new MeshStandardMaterial({ color: "#58633f", roughness: 0.95 });
    this.chosen = new MeshStandardMaterial({ color: "#6b7449", roughness: 0.9, emissive: "#262c16", emissiveIntensity: 0.5 });
    this.char = new MeshStandardMaterial({ color: "#17130f", roughness: 0.62, metalness: 0.05 });
    this.smoke = new MeshStandardMaterial({ color: "#6a5a49", roughness: 0.85, map: this.oak.map });
    this.water = new MeshStandardMaterial({ color: "#10161a", roughness: 0.42, metalness: 0.1 });
    this.glow = new MeshBasicMaterial({ color: "#ffb066" });
    this.base = [0];
    const sunk = house.plan.sunk ?? 0;
    for (const level of house.plan.levels) {
      this.base.push(this.base.at(-1) + level.height);
    }
    const drop = this.base[sunk];
    this.base = this.base.map(value => value - drop + 0.12);
    this.sunk = sunk;
    this.land();
    // A floor below ground is lifted clear of the land, which would otherwise cover it.
    this.above = [...this.group.children];
    house.plan.levels.forEach((level, index) => this.level(level, index));
    this.roofs();
  }

  add(solid, material, parent = this.group, shadow = true) {
    const geometry = solid instanceof Solid ? solid.geometry() : solid;
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = shadow;
    parent.add(mesh);
    return mesh;
  }

  /** The plinth, the ground and everything that stands on it. */
  land() {
    const { site } = this.house.plan;
    const [cx, cy] = site.centre;
    const [w, d] = site.size;
    const edge = [cx - w / 2, cy - d / 2, cx + w / 2, cy + d / 2];
    this.edge = edge;
    const slab = site.hills ? 1.3 : 0.5;
    const lip = Math.max(w, d) * 0.012;
    this.add(new Solid().box(edge[0] - lip, -slab - w * 0.045, edge[1] - lip, edge[2] + lip, -slab, edge[3] + lip), this.char);
    this.add(new Solid().box(edge[0], -slab, edge[1], edge[2], -slab + 0.06, edge[3]), this.water, this.group, false).receiveShadow = true;

    const creek = site.creek ? curve(site.creek.points) : null;
    const lake = site.lake ? curve([...site.lake.slice(0, -2)], 3).concat(site.lake.slice(-2)) : null;
    const inLake = (x, y) => {
      let inside = false;
      for (let i = 0, j = lake.length - 1; i < lake.length; j = i++) {
        if ((lake[i][1] > y) !== (lake[j][1] > y) && x < ((lake[j][0] - lake[i][0]) * (y - lake[i][1])) / (lake[j][1] - lake[i][1]) + lake[i][0]) {
          inside = !inside;
        }
      }
      const shore = distanceToLine(x, y, [...lake, lake[0]]);
      return inside ? -shore : shore;
    };
    const ground = this.house.plan.levels[this.sunk];
    const pad = bounds(ground.rooms);
    const dug = this.sunk ? pad : null;
    const dry = (x, y) => Math.min(
      creek ? distanceToLine(x, y, creek) - site.creek.width / 2 : 1,
      lake ? inLake(x, y) : 1,
      dug ? outsideBox(x, y, dug) - 0.01 || -1 : 1,
      1,
    );
    const cell = site.hills ? 1.1 : 0.55;
    const base = creek || lake || dug
      ? sheet(dry, edge, cell, -slab, slab)
      : new Solid().box(edge[0], -slab, edge[1], edge[2], 0, edge[3]).geometry();
    this.add(base, this.oak);

    this.height = () => 0;
    if (site.hills) {
      const flat = [pad, ...(site.barns ?? []).map(b => [b.at[0], b.at[1], b.at[0] + b.size[0], b.at[1] + b.size[1]])];
      const step = site.step;
      const wave = (x, y) => Math.sin(x * 0.11 + 1.7) * Math.cos(y * 0.13) * 0.9 + Math.sin(x * 0.23 + y * 0.19) * 0.45;
      const height = (x, y) => {
        const raw = site.hills.reduce((sum, [hx, hy, r, h]) => sum + h * Math.exp(-(((x - hx) ** 2 + (y - hy) ** 2) / (r * r)) * 1.6), 0);
        const clear = Math.min(...flat.map(b => smooth(3, 17, outsideBox(x, y, b))));
        const bank = !creek && !lake ? 1 : smooth(0.4, 11, dry(x, y) >= 1 ? (creek ? distanceToLine(x, y, creek) - site.creek.width / 2 : inLake(x, y)) : dry(x, y));
        return (raw + wave(x, y) * smooth(1, 5, raw)) * clear * bank - 0.35;
      };
      const top = Math.max(...site.hills.map(h => h[3])) * 1.5;
      for (let y = 0; y < top; y += step) {
        const layer = sheet((x, z) => height(x, z) - y - step * 0.3, edge, 1.25, y, step);
        if (!layer) {
          break;
        }
        this.add(layer, this.oak);
      }
      this.height = (x, y) => {
        const h = height(x, y) - step * 0.3;
        return h <= 0 ? 0 : Math.ceil(h / step) * step;
      };
    }

    const oak = new Solid();
    const moss = new Solid();
    const smoke = new Solid();
    for (const [x, y, sx, sy] of [...(site.terraces ?? []), ...(site.paths ?? [])]) {
      smoke.box(Math.max(x, edge[0]), 0, Math.max(y, edge[1]), Math.min(x + sx, edge[2]), 0.09, Math.min(y + sy, edge[3]));
    }
    for (const [x, y, sx, sy] of site.moss ?? []) {
      moss.box(x, 0, y, x + sx, 0.16, y + sy);
    }
    for (const [x0, y0, x1, y1, h, kind] of site.hedges ?? []) {
      const t = kind === "wall" ? 0.16 : 0.42;
      const clip = (value, low, high) => clamp(value, low + 0.05, high - 0.05);
      (kind === "wall" ? oak : moss).box(
        clip(Math.min(x0, x1) - t, edge[0], edge[2]), 0, clip(Math.min(y0, y1) - t, edge[1], edge[3]),
        clip(Math.max(x0, x1) + t, edge[0], edge[2]), h, clip(Math.max(y0, y1) + t, edge[1], edge[3]));
    }
    const next = new Solid();
    for (const [x, y, sx, sy, h, rise] of site.neighbours ?? []) {
      next.box(x, 0, y, x + sx, h, y + sy).gable(x, y, x + sx, y + sy, h, rise, "x");
    }
    for (const [x, y, r] of site.stones ?? []) {
      smoke.box(x - r * 0.6, 0.1, y - r * 0.4, x + r * 0.6, 0.1 + r * 0.9, y + r * 0.4);
    }
    for (const barn of site.barns ?? []) {
      const [x, y] = barn.at;
      const [sx, sy] = barn.size;
      oak.box(x, 0, y, x + sx, barn.height, y + sy);
      oak.gable(x - 0.4, y - 0.4, x + sx + 0.4, y + sy + 0.4, barn.height + 0.16, barn.rise, barn.axis);
      // A dark door in each gable end.
      if (barn.axis === "x") {
        smoke.box(x - 0.06, 0, y + sy / 2 - 1.3, x + sx + 0.06, Math.min(3.2, barn.height * 0.8), y + sy / 2 + 1.3);
      } else {
        smoke.box(x + sx / 2 - 1.3, 0, y - 0.06, x + sx / 2 + 1.3, Math.min(3.2, barn.height * 0.8), y + sy + 0.06);
      }
    }
    for (const flat of site.fences ?? []) {
      const line = [];
      for (let i = 0; i < flat.length; i += 2) {
        line.push([flat[i], flat[i + 1]]);
      }
      for (let i = 0; i + 1 < line.length; i++) {
        const [[ax, ay], [bx, by]] = [line[i], line[i + 1]];
        const count = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 3.4));
        for (let n = 0; n <= count; n++) {
          const [x, y] = [ax + ((bx - ax) * n) / count, ay + ((by - ay) * n) / count];
          if (outsideBox(x, y, edge) === 0 && dry(x, y) > 0) {
            oak.box(x - 0.11, this.height(x, y), y - 0.11, x + 0.11, this.height(x, y) + 1.35, y + 0.11);
          }
        }
        for (const y of [0.55, 1.05]) {
          oak.box(Math.max(edge[0], Math.min(ax, bx) - 0.05), y, Math.min(ay, by) - 0.05, Math.min(edge[2], Math.max(ax, bx) + 0.05), y + 0.1, Math.max(ay, by) + 0.05);
        }
      }
    }
    // The houses next door step aside when this one is opened.
    this.next = new Group();
    this.group.add(this.next);
    if (!next.empty) {
      this.add(next, this.smoke, this.next);
    }
    for (const [solid, material] of [[oak, this.oak], [moss, this.moss], [smoke, this.smoke]]) {
      if (!solid.empty) {
        this.add(solid, material);
      }
    }
    this.plant(site, edge, dry);
  }

  plant(site, edge, dry) {
    const next = seeded(this.house.id);
    const clear = [bounds(this.house.plan.levels[this.sunk].rooms), ...(site.barns ?? []).map(b => [b.at[0], b.at[1], b.at[0] + b.size[0], b.at[1] + b.size[1]])];
    const pines = [];
    for (const [px, py, r, count] of site.pines ?? []) {
      for (let i = 0; i < count; i++) {
        const angle = next() * Math.PI * 2;
        const far = Math.sqrt(next()) * r;
        const [x, y, h] = [px + Math.cos(angle) * far * 1.5, py + Math.sin(angle) * far, 5 + next() * 5];
        const inside = x > edge[0] + 1.5 && x < edge[2] - 1.5 && y > edge[1] + 1.5 && y < edge[3] - 1.5;
        if (inside && dry(x, y) > 0.8 && clear.every(b => outsideBox(x, y, b) > 2.4)) {
          pines.push([x, this.height(x, y), y, h]);
        }
      }
    }
    const matrix = new Matrix4();
    const turn = new Quaternion();
    if (pines.length) {
      for (const [bottom, top, wide] of [[0.1, 0.62, 0.17], [0.34, 1, 0.125]]) {
        const mesh = new InstancedMesh(new ConeGeometry(1, 1, 9), this.moss, pines.length);
        pines.forEach(([x, y, z, h], i) => {
          matrix.compose(new Vector3(x, y + h * (bottom + top) / 2, z), turn.setFromAxisAngle(new Vector3(0, 1, 0), i), new Vector3(h * wide, h * (top - bottom), h * wide));
          mesh.setMatrixAt(i, matrix);
        });
        mesh.castShadow = mesh.receiveShadow = true;
        this.group.add(mesh);
      }
    }
    const rounds = [...(site.trees ?? []), ...(site.rounds ?? [])];
    const all = [...rounds.map(([x, z, h]) => [x, this.height(x, z), z, h]), ...pines];
    if (all.length) {
      const trunk = new InstancedMesh(new CylinderGeometry(0.07, 0.1, 1, 6), this.oak, all.length);
      all.forEach(([x, y, z, h], i) => {
        const tall = h * 0.5;
        matrix.compose(new Vector3(x, y + tall / 2, z), turn.identity(), new Vector3(h * 0.16 + 0.4, tall, h * 0.16 + 0.4));
        trunk.setMatrixAt(i, matrix);
      });
      trunk.castShadow = true;
      this.group.add(trunk);
    }
    if (rounds.length) {
      const crown = new InstancedMesh(new IcosahedronGeometry(1, 4), this.moss, rounds.length);
      rounds.forEach(([x, z, h], i) => {
        matrix.compose(new Vector3(x, this.height(x, z) + h * 0.66, z), turn.identity(), new Vector3(h * 0.33, h * 0.36, h * 0.33));
        crown.setMatrixAt(i, matrix);
      });
      crown.castShadow = crown.receiveShadow = true;
      this.group.add(crown);
    }
  }

  /** One floor: its boards, its walls at full height and at cut height, and its furniture. */
  level(level, index) {
    const y = this.base[index];
    const group = new Group();
    const full = new Group();
    const cut = new Group();
    const inside = new Group();
    group.add(full, cut, inside);
    this.group.add(group);
    for (const room of level.rooms) {
      if (room.kind === "void") {
        continue;
      }
      const [x, z] = room.at;
      const [w, d] = room.size;
      const mesh = this.add(new Solid().box(x + 0.01, y - 0.12, z + 0.01, x + w - 0.01, y, z + d - 0.01), room.kind === "outside" && !room.id.includes("porch") ? this.moss : this.floorOak, group);
      mesh.userData.room = room.id;
      this.rooms.set(room.id, { room, mesh, level: index, rest: mesh.material, y });
    }
    const walls = layout(level);
    const cutTo = 1.2;
    const [tall, low, panes, posts] = [new Solid(), new Solid(), new Solid(), new Solid()];
    for (const wall of walls) {
      if (wall.kind === "rail") {
        const count = Math.max(1, Math.round((wall.to - wall.from) / 3));
        const covered = this.house.plan.roofs.some(roof => {
          const [rx, rz] = roof.at;
          const [m, c] = wall.way === "h" ? [(wall.from + wall.to) / 2, wall.c] : [wall.c, (wall.from + wall.to) / 2];
          return m >= rx - 0.1 && m <= rx + roof.size[0] + 0.1 && c >= rz - 0.1 && c <= rz + roof.size[1] + 0.1;
        });
        if (covered) {
          for (let i = 0; i <= count; i++) {
            const at = wall.from + ((wall.to - wall.from) * i) / count;
            const [px, pz] = wall.way === "h" ? [at, wall.c] : [wall.c, at];
            posts.box(px - 0.11, y, pz - 0.11, px + 0.11, y + level.height, pz + 0.11);
          }
        }
        continue;
      }
      const t = (wall.kind === "outer" ? OUTER : INNER) / 2;
      const block = (solid, from, to, y0, y1, thick = t) => wall.way === "h"
        ? solid.box(from, y0, wall.c - thick, to, y1, wall.c + thick)
        : solid.box(wall.c - thick, y0, from, wall.c + thick, y1, to);
      const top = y + level.height - (this.house.plan.levels[index + 1] ? 0.12 : 0);
      let from = wall.from - (wall.kind === "outer" ? t : 0);
      const end = wall.to + (wall.kind === "outer" ? t : 0);
      for (const item of [...wall.openings, null]) {
        const to = item ? item.from : end;
        block(tall, from, to, y, top);
        block(low, from, to, y, y + cutTo);
        if (item) {
          const sill = item.type === "door" ? 0 : item.to - item.from > 2.8 ? 0.45 : 0.85;
          const head = Math.min(level.height - 0.35, item.type === "door" ? (item.wide ? 2.45 : 2.1) : level.height - 0.42);
          block(tall, item.from, item.to, y + head, top);
          if (sill) {
            block(tall, item.from, item.to, y, y + sill);
            block(low, item.from, item.to, y, y + sill);
          }
          if (wall.kind === "outer") {
            block(panes, item.from, item.to, y + sill, y + head, 0.03);
            const bars = Math.max(1, Math.round((item.to - item.from) / 0.9));
            for (let i = item.type === "door" && !item.wide ? bars : 1; i < bars; i++) {
              const at = item.from + ((item.to - item.from) * i) / bars;
              block(tall, at - 0.035, at + 0.035, y + sill, y + head, 0.06);
            }
          }
          from = item.to;
        }
      }
    }
    this.add(tall, this.oak, full);
    if (!panes.empty) {
      const mesh = this.add(panes, this.glow, full, false);
      mesh.userData.pane = true;
    }
    if (!posts.empty) {
      this.add(posts, this.oak, full);
    }
    this.add(low, this.oak, cut);
    const goods = new Solid();
    for (const room of level.rooms) {
      furnish(goods, room, y, walls);
    }
    if (!goods.empty) {
      this.add(goods, this.smoke, inside);
    }
    cut.visible = false;
    this.levels.push({ group, full, cut, inside, y, height: level.height });
  }

  roofs() {
    this.roof = new Group();
    // Rooms inside a roof are drawn only when the model is open.
    this.under = Math.max(...this.house.plan.roofs.map(roof => roof.level));
    const crest = Math.max(...this.house.plan.roofs.map(roof => this.base[roof.level] + (roof.type === "lantern" ? 0 : roof.rise ?? 0)));
    this.group.add(this.roof);
    const solid = new Solid();
    const panes = new Solid();
    for (const roof of this.house.plan.roofs) {
      const over = roof.over ?? 0.25;
      const [x, z] = roof.at;
      const [w, d] = roof.size;
      const y = this.base[roof.level] + (roof.lift ?? 0) + (roof.type === "flat" ? 0 : 0.1);
      const [x0, z0, x1, z1] = [x - over, z - over, x + w + over, z + d + over];
      if (roof.type === "flat") {
        solid.box(x0, y, z0, x1, y + 0.34, z1);
      } else if (roof.type === "gable") {
        solid.gable(x0, z0, x1, z1, y, roof.rise, roof.axis);
        if (roof.rise > 2.5 && roof.eyes !== false) {
          const [mx, mz, r] = [x + w / 2, z + d / 2, Math.min(0.75, roof.rise * 0.16)];
          const [low, high] = [y + 0.5, y + 0.5 + r * 2.2];
          for (const end of [0, 1]) {
            if (roof.axis === "x") {
              const at = end ? x1 : x0;
              panes.box(at - 0.05, low, mz - r, at + 0.05, high, mz + r);
              solid.box(at - 0.08, low, mz - 0.04, at + 0.08, high, mz + 0.04);
            } else {
              const at = end ? z1 : z0;
              panes.box(mx - r, low, at - 0.05, mx + r, high, at + 0.05);
              solid.box(mx - 0.04, low, at - 0.08, mx + 0.04, high, at + 0.08);
            }
          }
        }
        if (roof.glazed) {
          // An A-frame's glass end: one lit triangle behind its timbers.
          const [m, foot, z2] = [x + w / 2, y + 0.25, z1 + 0.03];
          const half = share => (w / 2 + over) * (1 - share) - 0.55;
          const rise = roof.rise * (half(0.25 / roof.rise) / (w / 2 + over));
          panes.face([m - half(0), foot, z2], [m + half(0), foot, z2], [m, foot + rise, z2]);
          for (const up of [0.24, 0.52]) {
            const reach = half(0) * (1 - up);
            solid.box(m - reach, foot + rise * up - 0.09, z2 - 0.02, m + reach, foot + rise * up + 0.09, z2 + 0.1);
          }
          for (const across of [-0.5, 0, 0.5]) {
            solid.box(m + half(0) * across - 0.07, foot, z2 - 0.02, m + half(0) * across + 0.07, foot + rise * (1 - Math.abs(across)), z2 + 0.1);
          }
        }
      } else if (roof.type === "hip") {
        solid.gable(x0, z0, x1, z1, y, roof.rise, w >= d ? "x" : "z", Math.min(w, d) / 2 + over - 0.001);
      } else if (roof.type === "shed") {
        solid.shed(x0, z0, x1, z1, y, roof.rise, roof.high);
      } else if (roof.type === "lantern") {
        panes.box(x + 0.1, y, z + 0.1, x + w - 0.1, y + roof.rise, z + d - 0.1);
        for (const [px, pz] of [[x, z], [x + w, z], [x, z + d], [x + w, z + d], [x + w / 2, z], [x + w / 2, z + d], [x, z + d / 2], [x + w, z + d / 2]]) {
          solid.box(px - 0.09, y - 0.8, pz - 0.09, px + 0.09, y + roof.rise, pz + 0.09);
        }
        solid.gable(x0, z0, x1, z1, y + roof.rise + 0.16, 1.1, "x", w / 2 + over - 0.001);
      }
    }
    for (const [x, z, h] of this.house.plan.chimneys ?? []) {
      const y = this.base[Math.max(1, this.house.plan.roofs[0].level)];
      const top = Math.min(y + h, crest + 1.3);
      solid.box(x - 0.55, y, z - 0.4, x + 0.55, top, z + 0.4);
      solid.box(x - 0.65, top - 0.35, z - 0.5, x + 0.65, top - 0.15, z + 0.5);
    }
    this.add(solid, this.oak, this.roof);
    if (!panes.empty) {
      this.add(panes, this.glow, this.roof, false);
    }
  }

  /** Show the house whole (level null), or lifted open at one floor. */
  open(level) {
    for (const item of this.above) item.visible = level === null || level >= this.sunk;
    this.roof.visible = this.next.visible = level === null;
    this.levels.forEach((item, index) => {
      item.group.visible = level === null ? index < this.under : index <= level;
      const cut = index === level;
      item.full.visible = !cut;
      item.cut.visible = cut;
      item.inside.visible = level !== null && index === level;
    });
  }

  /** The middle of one floor, in the scene's own measure. */
  middle(level) {
    const [x0, y0, x1, y1] = bounds(this.house.plan.levels[level].rooms);
    return [(x0 + x1) / 2 - this.centre[0], this.base[level] + 1, (y0 + y1) / 2 - this.centre[1]];
  }

  /** The middle of one room, for the camera to look at. */
  spot(id, level) {
    const room = this.house.plan.levels[level]?.rooms.find(item => item.id === id);
    return room ? [room.at[0] + room.size[0] / 2 - this.centre[0], this.base[level] + 1, room.at[1] + room.size[1] / 2 - this.centre[1]] : this.middle(level);
  }

  choose(id) {
    for (const [key, item] of this.rooms) {
      item.mesh.material = key === id ? this.chosen : item.rest;
    }
  }

  glowAt(power) {
    this.glow.color.set("#ffb066").multiplyScalar(0.12 + power * 0.36);
  }

  dispose() {
    this.group.traverse(node => node.geometry?.dispose());
    this.oak.map.dispose();
    for (const material of [this.oak, this.floorOak, this.moss, this.chosen, this.char, this.smoke, this.water, this.glow]) {
      material.dispose();
    }
  }
}

/** Plain blocks for beds, tables and baths, enough to give each room its scale. */
function furnish(solid, room, y, walls) {
  const [x, z] = room.at;
  const [w, d] = room.size;
  const near = 0.24;
  const busy = side => walls.some(wall => {
    const line = { N: z, S: z + d, W: x, E: x + w }[side];
    const way = side === "N" || side === "S" ? "h" : "v";
    const [from, to] = way === "h" ? [x, x + w] : [z, z + d];
    return wall.way === way && Math.abs(wall.c - line) < 0.01 && wall.openings.some(o => o.type === "door" && o.from < to && o.to > from);
  });
  /** A block set against a side: along is centred, deep comes off the wall. */
  const against = (side, along, deep, h, off = 0, up = 0) => {
    const [cx, cz] = [x + w / 2, z + d / 2];
    if (side === "N") solid.box(cx - along / 2, y + up, z + near + off, cx + along / 2, y + up + h, z + near + off + deep);
    if (side === "S") solid.box(cx - along / 2, y + up, z + d - near - off - deep, cx + along / 2, y + up + h, z + d - near - off);
    if (side === "W") solid.box(x + near + off, y + up, cz - along / 2, x + near + off + deep, y + up + h, cz + along / 2);
    if (side === "E") solid.box(x + w - near - off - deep, y + up, cz - along / 2, x + w - near - off, y + up + h, cz + along / 2);
  };
  const free = ["W", "E", "N", "S"].filter(side => !busy(side));
  const span = side => side === "N" || side === "S" ? w : d;
  const depth = side => side === "N" || side === "S" ? d : w;
  const name = room.name.toLowerCase();
  if (room.kind === "bed") {
    const side = free.find(s => span(s) > 2.6 && depth(s) > 3) ?? free[0] ?? "N";
    if (depth(side) < 2.9) {
      return;
    }
    if (name.includes("bunk")) {
      against(side, Math.min(span(side) - 0.8, 4.2), 0.95, 0.4);
      against(side, Math.min(span(side) - 0.8, 4.2), 0.95, 0.16, 0, 1.0);
      return;
    }
    against(side, 1.8, 2.05, 0.46);
    against(side, 2.0, 0.1, 1.05, -0.04);
  } else if (room.kind === "bath") {
    const side = free.find(s => span(s) > 1.9) ?? "N";
    against(side, 1.65, 0.74, 0.54);
  } else if (name.includes("kitchen")) {
    const side = free.find(s => span(s) > 3) ?? "N";
    against(side, span(side) - 1, 0.62, 0.92);
    const long = w > d;
    const [lx, lz] = long ? [Math.min(3.2, w - 3), 1.0] : [1.0, Math.min(3.2, d - 3)];
    solid.box(x + w / 2 - lx / 2, y + 0.66, z + d / 2 - lz / 2, x + w / 2 + lx / 2, y + 0.76, z + d / 2 + lz / 2);
    solid.box(x + w / 2 - lx / 2 + 0.2, y, z + d / 2 - 0.12, x + w / 2 + lx / 2 - 0.2, y + 0.66, z + d / 2 + 0.12);
  } else if (name.includes("dining")) {
    const long = w > d;
    const [lx, lz] = long ? [w * 0.56, 1.1] : [1.1, d * 0.56];
    solid.box(x + w / 2 - lx / 2, y + 0.66, z + d / 2 - lz / 2, x + w / 2 + lx / 2, y + 0.76, z + d / 2 + lz / 2);
    solid.box(x + w / 2 - lx / 2 + 0.25, y, z + d / 2 - lz / 2 + 0.25, x + w / 2 + lx / 2 - 0.25, y + 0.66, z + d / 2 + lz / 2 - 0.25);
  } else if (room.kind === "living") {
    const [cx, cz] = [x + w / 2, z + d / 2];
    solid.box(cx - 1.15, y, cz + 0.95, cx + 1.15, y + 0.42, cz + 1.8).box(cx - 1.15, y + 0.42, cz + 1.6, cx + 1.15, y + 0.78, cz + 1.8);
    solid.box(cx - 1.15, y, cz - 1.8, cx + 1.15, y + 0.42, cz - 0.95).box(cx - 1.15, y + 0.42, cz - 1.8, cx + 1.15, y + 0.78, cz - 1.6);
    solid.box(cx - 0.6, y, cz - 0.35, cx + 0.6, y + 0.3, cz + 0.35);
  } else if (room.kind === "study") {
    const side = free.find(s => span(s) > 2) ?? "N";
    against(side, Math.min(span(side) - 0.6, 4), 0.34, 2.0);
    solid.box(x + w / 2 - 0.9, y + 0.68, z + d / 2 - 0.4, x + w / 2 + 0.9, y + 0.76, z + d / 2 + 0.4);
    solid.box(x + w / 2 - 0.85, y, z + d / 2 - 0.35, x + w / 2 - 0.35, y + 0.68, z + d / 2 + 0.35);
  } else if (room.kind === "stair") {
    const [x0, z0, x1, z1] = flight(room, walls);
    const [run, across] = [x1 - x0, z1 - z0];
    const long = run > across;
    const steps = 9;
    for (let i = 0; i < steps; i++) {
      const h = 0.16 * (i + 1);
      const [a, b] = [i / steps, (i + 1) / steps];
      if (long) solid.box(x0 + 0.1 + (run - 0.2) * a, y, z0 + 0.1, x0 + 0.1 + (run - 0.2) * b, y + h, z1 - 0.1);
      else solid.box(x0 + 0.1, y, z1 - 0.1 - (across - 0.2) * b, x1 - 0.1, y + h, z1 - 0.1 - (across - 0.2) * a);
    }
  }
}

/** Shared scene set-up: renderer, lights and a soft pool of shadow under the plinth. */
export class Stage {
  constructor(canvas, { still = false, lite = false } = {}) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: still, powerPreference: "low-power" });
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(26, 1, 0.1, 900);
    this.sky = new HemisphereLight("#ffffff", "#000000", 1);
    this.scene.add(this.sky);
    const lamp = size => {
      const light = new DirectionalLight("#ffffff", 1);
      light.castShadow = true;
      light.shadow.mapSize.set(size, size);
      light.shadow.bias = -0.0005;
      light.shadow.normalBias = 0.06;
      light.shadow.radius = size > 1500 ? 5 : 7;
      this.scene.add(light, light.target);
      return light;
    };
    this.sun = SUN.slice(0, lite ? 2 : 4).map(() => lamp(still ? 4096 : 2048));
    this.dome = DOME.slice(0, lite ? 3 : 5).map(() => lamp(still ? 2048 : 1024));
  }

  show(model) {
    this.model = model;
    this.scene.add(model.group);
    const [w, d] = model.house.plan.site.size;
    this.reach = Math.hypot(w, d) / 2;
    for (const light of [...this.sun, ...this.dome]) {
      const cam = light.shadow.camera;
      cam.left = cam.bottom = -this.reach;
      cam.right = cam.top = this.reach;
      cam.near = 1;
      cam.far = this.reach * 5;
      cam.updateProjectionMatrix();
    }
    this.light(1);
  }

  /** 0 is midday, 1 is dusk and 2 is night. Anything between is a blend of its neighbours. */
  light(hour) {
    const steps = [LIGHT.day, LIGHT.dusk, LIGHT.night];
    const from = steps[Math.min(1, Math.floor(hour))];
    const to = steps[Math.min(1, Math.floor(hour)) + 1];
    const part = hour - Math.min(1, Math.floor(hour));
    const mix = (a, b) => typeof a === "number" ? a + (b - a) * part : Array.isArray(a) ? a.map((value, i) => mix(value, b[i])) : new Color(a).lerp(new Color(b), part);
    const set = Object.fromEntries(Object.keys(from).map(key => [key, mix(from[key], to[key])]));
    // The lamp stands to one side of the front the visitor sees first, whichever way it faces.
    const view = this.model.house.view ?? 0.45;
    const front = Math.round(view / Math.PI) * Math.PI;
    const side = front + (front < view ? -1 : 1) * set.round;
    const flat = Math.hypot(set.sun[0], set.sun[2]);
    const sun = [Math.sin(side) * flat, set.sun[1], Math.cos(side) * flat];
    this.sun.forEach((light, i) => {
      light.color.set(set.key);
      light.intensity = set.keyPower / this.sun.length;
      light.position.set(sun[0] + SUN[i][0], sun[1] + SUN[i][1] * 0.5, sun[2] + SUN[i][1]).normalize().multiplyScalar(this.reach * 2.4);
    });
    this.dome.forEach((light, i) => {
      light.color.set(set.dome);
      light.intensity = set.domePower / this.dome.length;
      light.position.set(...DOME[i]).normalize().multiplyScalar(this.reach * 2.4);
    });
    this.sky.color.set(set.sky);
    this.sky.groundColor.set(set.ground);
    this.sky.intensity = set.fill;
    this.model.glowAt(set.glow);
    this.renderer.shadowMap.needsUpdate = true;
  }

  size(width, height, ratio) {
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  /** Look at a point from an angle round, an angle up and a distance. */
  aim([x, y, z], round, up, far) {
    this.camera.position.set(x + Math.sin(round) * Math.cos(up) * far, y + Math.sin(up) * far, z + Math.cos(round) * Math.cos(up) * far);
    this.camera.lookAt(x, y, z);
  }

  draw() {
    this.renderer.render(this.scene, this.camera);
  }
}

export { bounds, Color, PointLight, Raycaster, roomsOf, Vector2, Vector3 };
