// Small solid shapes, gathered into one mesh each so a whole house draws in a few calls.
import { BufferAttribute, BufferGeometry, ExtrudeGeometry, Path, Shape } from "../vendor/three.js";

/** Collects flat-sided solids. y is up. */
export class Solid {
  constructor() {
    this.position = [];
    this.normal = [];
    this.uv = [];
  }

  /** One flat polygon, corners anticlockwise seen from outside. */
  face(...corners) {
    const [a, b, c] = corners;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const length = Math.hypot(...n) || 1;
    n.forEach((_, i) => { n[i] /= length; });
    const flat = Math.abs(n[1]) > 0.7;
    const place = p => flat ? [p[0], p[2]] : Math.abs(n[0]) > Math.abs(n[2]) ? [p[2], p[1]] : [p[0], p[1]];
    for (let i = 1; i + 1 < corners.length; i++) {
      for (const p of [a, corners[i], corners[i + 1]]) {
        this.position.push(...p);
        this.normal.push(...n);
        this.uv.push(...place(p).map(value => value * 0.14));
      }
    }
    return this;
  }

  box(x0, y0, z0, x1, y1, z1) {
    if (x1 - x0 < 1e-4 || y1 - y0 < 1e-4 || z1 - z0 < 1e-4) {
      return this;
    }
    this.face([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
    this.face([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
    this.face([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    this.face([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    this.face([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
    this.face([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    return this;
  }

  /** A pitched roof: ridge along x or z, flat underneath. hip pulls the ridge ends in. */
  gable(x0, z0, x1, z1, y, rise, axis, hip = 0) {
    const t = 0.16;
    if (axis === "x") {
      const m = (z0 + z1) / 2;
      const [r0, r1, top] = [x0 + hip, x1 - hip, y + rise];
      this.box(x0, y - t, z0, x1, y, z1);
      this.face([x0, y, z1], [x1, y, z1], [r1, top, m], [r0, top, m]);
      this.face([x1, y, z0], [x0, y, z0], [r0, top, m], [r1, top, m]);
      this.face([x0, y, z0], [x0, y, z1], [r0, top, m]);
      this.face([x1, y, z1], [x1, y, z0], [r1, top, m]);
    } else {
      const m = (x0 + x1) / 2;
      const [r0, r1, top] = [z0 + hip, z1 - hip, y + rise];
      this.box(x0, y - t, z0, x1, y, z1);
      this.face([x1, y, z1], [x1, y, z0], [m, top, r0], [m, top, r1]);
      this.face([x0, y, z0], [x0, y, z1], [m, top, r1], [m, top, r0]);
      this.face([x0, y, z1], [x1, y, z1], [m, top, r1]);
      this.face([x1, y, z0], [x0, y, z0], [m, top, r0]);
    }
    return this;
  }

  /** A single slope, high on one side. */
  shed(x0, z0, x1, z1, y, rise, high) {
    const lift = { N: [rise, rise, 0, 0], S: [0, 0, rise, rise], W: [rise, 0, 0, rise], E: [0, rise, rise, 0] }[high];
    const t = 0.22;
    const [nw, ne, se, sw] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z], i) => [x, y + lift[i], z]);
    const up = p => [p[0], p[1] + t, p[2]];
    this.face(up(sw), up(se), up(ne), up(nw)).face(nw, ne, se, sw);
    for (const [a, b] of [[sw, se], [se, ne], [ne, nw], [nw, sw]]) {
      this.face(a, b, up(b), up(a));
    }
    // Close the triangle between the wall head and the slope.
    const base = p => [p[0], y, p[2]];
    for (const [a, b] of [[sw, se], [se, ne], [ne, nw], [nw, sw]]) {
      if (a[1] > y || b[1] > y) {
        this.face(base(a), base(b), b, a);
      }
    }
    return this;
  }

  geometry() {
    const out = new BufferGeometry();
    out.setAttribute("position", new BufferAttribute(new Float32Array(this.position), 3));
    out.setAttribute("normal", new BufferAttribute(new Float32Array(this.normal), 3));
    out.setAttribute("uv", new BufferAttribute(new Float32Array(this.uv), 2));
    return out;
  }

  get empty() {
    return this.position.length === 0;
  }
}

/** The outlines of where field(x, y) is above zero, by marching squares. */
function outlines(field, [x0, y0, x1, y1], cell) {
  const nx = Math.ceil((x1 - x0) / cell) + 2;
  const ny = Math.ceil((y1 - y0) / cell) + 2;
  const px = i => Math.min(x1, Math.max(x0, x0 + (i - 1) * cell));
  const py = j => Math.min(y1, Math.max(y0, y0 + (j - 1) * cell));
  const grid = [];
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      const edge = i === 0 || j === 0 || i === nx || j === ny;
      grid.push(edge ? -1 : field(px(i), py(j)));
    }
  }
  const at = (i, j) => grid[j * (nx + 1) + i];
  const next = new Map();
  const points = new Map();
  const cross = (i0, j0, i1, j1) => {
    const key = i0 === i1 ? `v${i0},${Math.min(j0, j1)}` : `h${Math.min(i0, i1)},${j0}`;
    if (!points.has(key)) {
      const [a, b] = [at(i0, j0), at(i1, j1)];
      // At the border the wall stands exactly on the plinth's edge.
      const t = Math.min(0.999, Math.max(0.001, a / (a - b)));
      points.set(key, [px(i0) + (px(i1) - px(i0)) * t, py(j0) + (py(j1) - py(j0)) * t]);
    }
    return key;
  };
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const code = (at(i, j) > 0 ? 8 : 0) | (at(i + 1, j) > 0 ? 4 : 0) | (at(i + 1, j + 1) > 0 ? 2 : 0) | (at(i, j + 1) > 0 ? 1 : 0);
      if (code === 0 || code === 15) {
        continue;
      }
      const T = () => cross(i, j, i + 1, j);
      const B = () => cross(i, j + 1, i + 1, j + 1);
      const L = () => cross(i, j, i, j + 1);
      const R = () => cross(i + 1, j, i + 1, j + 1);
      const go = (a, b) => next.set(a, b);
      switch (code) {
        case 1: go(B(), L()); break;
        case 2: go(R(), B()); break;
        case 3: go(R(), L()); break;
        case 4: go(T(), R()); break;
        case 5: go(T(), L()); go(B(), R()); break;
        case 6: go(T(), B()); break;
        case 7: go(T(), L()); break;
        case 8: go(L(), T()); break;
        case 9: go(B(), T()); break;
        case 10: go(L(), B()); go(R(), T()); break;
        case 11: go(R(), T()); break;
        case 12: go(L(), R()); break;
        case 13: go(B(), R()); break;
        case 14: go(L(), B()); break;
      }
    }
  }
  const loops = [];
  while (next.size) {
    const loop = [];
    let key = next.keys().next().value;
    while (next.has(key)) {
      loop.push(points.get(key));
      const following = next.get(key);
      next.delete(key);
      key = following;
    }
    // Drop points that sit on a straight line between their neighbours.
    const apart = loop.filter((p, i) => Math.hypot(p[0] - loop.at(i - 1)[0], p[1] - loop.at(i - 1)[1]) > 1e-3);
    const slim = apart.filter((p, i) => {
      const a = apart.at(i - 1);
      const b = apart[(i + 1) % apart.length];
      return Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) > 0.004;
    });
    if (slim.length > 2) {
      loops.push(slim);
    }
  }
  return loops;
}

const area = loop => loop.reduce((sum, p, i) => {
  const q = loop[(i + 1) % loop.length];
  return sum + p[0] * q[1] - q[0] * p[1];
}, 0) / 2;

function within([x, y], loop) {
  let inside = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [[xi, yi], [xj, yj]] = [loop[i], loop[j]];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/** A sheet of timber cut to wherever field is above zero, like one layer of a contour model. */
export function sheet(field, bounds, cell, y, thickness) {
  const loops = outlines(field, bounds, cell).map(loop => ({ loop, area: Math.abs(area(loop)) })).sort((a, b) => b.area - a.area);
  const shapes = [];
  const solids = [];
  for (const { loop, area: size } of loops) {
    if (size < cell * cell * 2) {
      continue;
    }
    const parents = solids.filter(solid => within(loop[0], solid.loop));
    const depth = parents.reduce((sum, solid) => sum + 1 + solid.holes.filter(hole => within(loop[0], hole)).length, 0);
    if (depth % 2 === 1) {
      parents.at(-1).holes.push(loop);
      parents.at(-1).shape.holes.push(new Path().setFromPoints(loop.map(([x, z]) => ({ x, y: z }))));
    } else {
      const shape = new Shape();
      shape.setFromPoints(loop.map(([x, z]) => ({ x, y: z })));
      solids.push({ loop, holes: [], shape });
      shapes.push(shape);
    }
  }
  if (!shapes.length) {
    return null;
  }
  const geometry = new ExtrudeGeometry(shapes, { depth: thickness, bevelEnabled: false });
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, y + thickness, 0);
  const uv = geometry.getAttribute("uv");
  const position = geometry.getAttribute("position");
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, position.getX(i) * 0.05, (position.getZ(i) + position.getY(i)) * 0.05);
  }
  return geometry;
}
