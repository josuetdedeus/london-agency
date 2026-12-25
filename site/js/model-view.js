// The timber model on the page: turn it, open a floor, choose a room. The 3D code loads
// only when the model is near the screen. Until then, and wherever 3D is a poor idea, the
// page shows a still picture of the same model.
import { calm, el } from "./dom.js";

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

export class ModelView {
  /**
   * :param holder: The [data-model] element, with the still inside it.
   * :param house: The house's record.
   * :param onRoom: Called with a room id when the visitor taps one, or null.
   */
  constructor(holder, house, onRoom) {
    Object.assign(this, { holder, house, onRoom });
    this.level = null;
    this.room = null;
    const weak = navigator.connection?.saveData || (navigator.deviceMemory ?? 8) <= 2;
    if (calm() || weak) {
      this.offer();
    } else {
      this.watcher = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          this.watcher.disconnect();
          this.start();
        }
      }, { rootMargin: "500px" });
      this.watcher.observe(holder);
    }
  }

  /** Leave the still in place, with a button for those who want the real thing. */
  offer() {
    this.button = el("button", { type: "button", class: "model-offer", onclick: () => this.start() }, "Open the model");
    this.holder.append(this.button);
  }

  async start() {
    if (this.starting) {
      return this.starting;
    }
    this.watcher?.disconnect();
    this.starting = this.build().catch(error => {
      // No 3D here. The still, the plans and the room list carry on.
      console.info("The model stays a still picture:", error.message);
      this.failed = true;
      this.canvas?.remove();
      this.button?.remove();
    });
    return this.starting;
  }

  async build() {
    this.button?.remove();
    const { HouseModel, Raycaster, Stage, Vector2 } = await import("./model.js");
    const canvas = el("canvas", { tabindex: "0", role: "img", "aria-label": `Timber model of ${this.house.name}. Use the arrow keys to turn it, plus and minus to move closer or back.` });
    this.canvas = canvas;
    const lite = matchMedia("(pointer: coarse)").matches || (navigator.hardwareConcurrency ?? 8) <= 4;
    this.stage = new Stage(canvas, { lite });
    this.model = new HouseModel(this.house);
    this.stage.show(this.model);
    this.ray = new Raycaster();
    this.point = new Vector2();
    this.round = this.goalRound = this.house.view ?? 0.45;
    this.far = this.goalFar = this.rest();
    this.up = this.goalUp = 0.36;
    this.drift = 0;
    this.hour = 1;
    this.goalHour ??= 1;
    this.model.open(this.level);
    if (this.room) {
      this.model.choose(this.room);
    }
    this.sizes = new ResizeObserver(() => this.fit());
    this.sizes.observe(this.holder);
    this.sight = new IntersectionObserver(entries => {
      this.seen = entries.at(-1).isIntersecting;
      this.wake();
    });
    this.sight.observe(this.holder);
    this.holder.append(canvas);
    this.fit();
    this.listen();
    this.holder.classList.add("live");
    this.holder.closest("[data-rooms]")?.querySelector("[data-model-bar]")?.removeAttribute("hidden");
  }

  /** How far back to stand: the whole land, or close enough to read a floor. */
  rest() {
    const wide = this.holder.clientWidth / Math.max(1, this.holder.clientHeight);
    const narrow = wide < 1.1 ? 1.24 : 1;
    if (this.level === null) {
      return this.stage.reach * (this.house.plan.site.hills ? 3.25 : 3.5) * narrow;
    }
    const rooms = this.house.plan.levels[this.level].rooms;
    const span = Math.max(Math.max(...rooms.map(r => r.at[0] + r.size[0])) - Math.min(...rooms.map(r => r.at[0])), Math.max(...rooms.map(r => r.at[1] + r.size[1])) - Math.min(...rooms.map(r => r.at[1])));
    return Math.max(24, span * 2.5) * narrow;
  }

  fit() {
    const { clientWidth: w, clientHeight: h } = this.holder;
    if (w && h) {
      this.stage.size(w, h, Math.min(devicePixelRatio, 1.75));
      this.wake();
    }
  }

  listen() {
    const { canvas } = this;
    canvas.addEventListener("pointerdown", event => {
      if (event.button) return;
      this.held = { x: event.clientX, y: event.clientY, round: this.goalRound, up: this.goalUp, moved: false, at: event.timeStamp };
      this.drift = 0;
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener("pointermove", event => {
      if (!this.held) return;
      const dx = event.clientX - this.held.x;
      const dy = event.clientY - this.held.y;
      if (Math.hypot(dx, dy) > 6) this.held.moved = true;
      if (!this.held.moved) return;
      const last = this.goalRound;
      this.goalRound = this.held.round - dx * 0.0055;
      this.drift = (this.goalRound - last) * 0.5;
      if (event.pointerType === "mouse") {
        this.goalUp = clamp(this.held.up + dy * 0.003, 0.16, 1.15);
      }
      this.wake();
    });
    const drop = event => {
      if (this.held && !this.held.moved && event.type === "pointerup") this.tap(event);
      this.held = null;
      this.wake();
    };
    canvas.addEventListener("pointerup", drop);
    canvas.addEventListener("pointercancel", drop);
    canvas.addEventListener("keydown", event => {
      const move = { ArrowLeft: () => this.turn(-1), ArrowRight: () => this.turn(1), "+": () => this.zoom(-1), "=": () => this.zoom(-1), "-": () => this.zoom(1) }[event.key];
      if (move) {
        event.preventDefault();
        move();
      }
    });
    canvas.addEventListener("webglcontextlost", event => {
      event.preventDefault();
      this.dispose();
    });
  }

  tap(event) {
    if (this.level === null) {
      this.onRoom({ level: this.groundLevel() });
      return;
    }
    const box = this.canvas.getBoundingClientRect();
    this.point.set(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
    this.ray.setFromCamera(this.point, this.stage.camera);
    const meshes = [...this.model.rooms.values()].filter(item => item.level === undefined || item.level === this.level).map(item => item.mesh);
    const hit = this.ray.intersectObjects(meshes, false).find(item => this.house.plan.levels[this.level].rooms.some(room => room.id === item.object.userData.room));
    if (hit) {
      this.onRoom({ room: hit.object.userData.room });
    }
  }

  groundLevel() {
    return Math.max(0, this.house.plan.levels.findIndex(level => level.name.startsWith("Ground")));
  }

  turn(way) {
    this.goalRound += way * 0.42;
    this.wake();
  }

  zoom(way) {
    this.goalFar = clamp(this.goalFar * (way > 0 ? 1.22 : 0.82), 16, this.stage.reach * 4);
    this.wake();
  }

  open(level) {
    this.level = level;
    if (this.model) {
      this.model.open(level);
      this.stage.renderer.shadowMap.needsUpdate = true;
      this.goalFar = this.rest();
      this.goalUp = level === null ? 0.36 : 0.82;
      this.wake();
    }
  }

  choose(room) {
    this.room = room;
    this.model?.choose(room);
    if (this.model && this.level !== null) {
      this.goalFar = this.rest() * (room ? 0.94 : 1);
    }
    this.wake();
  }

  /** Move the light: 0 midday, 1 dusk, 2 night. */
  light(hour) {
    this.goalHour = hour;
    this.wake();
  }

  wake() {
    if (!this.frame && this.stage && this.seen !== false) {
      this.frame = requestAnimationFrame(() => this.step());
    }
  }

  step() {
    this.frame = null;
    if (!this.seen || !this.stage) {
      return;
    }
    if (!this.held && Math.abs(this.drift) > 0.0004) {
      this.goalRound += this.drift;
      this.drift *= 0.94;
    }
    const ease = calm() ? 1 : 0.09;
    this.round += (this.goalRound - this.round) * ease;
    this.up += (this.goalUp - this.up) * ease;
    this.far += (this.goalFar - this.far) * ease;
    const height = this.level === null ? (this.house.plan.site.hills ? 1.5 : 4) : 1.2;
    const middle = this.level === null ? [0, height, 0] : this.room ? this.model.spot(this.room, this.level).map((value, i) => value * 0.45 + this.model.middle(this.level)[i] * 0.55) : this.model.middle(this.level);
    this.eye ??= [...middle];
    this.eye = this.eye.map((value, i) => value + (middle[i] - value) * ease);
    const later = this.goalHour - this.hour;
    if (later) {
      this.hour = Math.abs(later) < 0.01 || calm() ? this.goalHour : this.hour + later * 0.14;
      this.stage.light(this.hour);
    }
    this.stage.aim(this.eye, this.round, this.up, this.far);
    this.stage.draw();
    const moving = Math.abs(this.goalRound - this.round) + Math.abs(this.goalUp - this.up) + Math.abs(this.goalFar - this.far) / 40 + Math.hypot(...this.eye.map((value, i) => value - middle[i])) / 20;
    if (this.hour !== this.goalHour || moving > 0.0006 || Math.abs(this.drift) > 0.0004) {
      this.wake();
    }
  }

  dispose() {
    this.watcher?.disconnect();
    this.sizes?.disconnect();
    this.sight?.disconnect();
    cancelAnimationFrame(this.frame);
    this.model?.dispose();
    this.stage?.renderer.dispose();
    this.canvas?.remove();
    this.holder.classList.remove("live");
    this.stage = this.model = null;
  }
}
