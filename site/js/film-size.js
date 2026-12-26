// Which file of a clip to play, and whether this browser can keep up with it.
export const SIZES = ["uhd", "qhd", "hd"];

/**
 * A desk starts full-width film at 3840 and anything narrower at 2560, and never goes below 2560.
 * A phone starts at 2560 for a full screen and 1280 for a small space.
 * :param slow: The line is slow. low: this browser has been losing frames. Either one goes one size down.
 */
export function sizeFor(box, { dense, wide, slow = false, low = false }) {
  const full = box.clientWidth > wide * 0.6;
  // A film covers its box, so a tall one needs a file wider than the box.
  const needs = Math.max(box.clientWidth, (box.clientHeight * 16) / 9) * dense;
  const phone = wide < 1000;
  const start = phone ? (full && dense > 1.5 ? 1 : 2) : full || needs > 2560 ? 0 : 1;
  return SIZES[Math.min(phone ? 2 : 1, start + (slow || low ? 1 : 0))];
}

/** A clip's first two seconds are not measured: it is still loading, and lying over the one before. */
const SETTLE = 2;
/** Fewer frames than this say nothing. */
const ENOUGH = 45;

/** Counts the frames that one clip loses in steady play, and nothing else. */
export class Meter {
  lost = 0;
  all = 0;
  since = null;
  last = null;

  /** :param steady: Playing alone, in a tab that is showing, on a page that has loaded. time: in seconds. */
  read({ steady, time, lost, all }) {
    if (!steady) {
      this.since = null;
      this.last = null;
      return;
    }
    this.since ??= time;
    if (time - this.since < SETTLE) return;
    if (this.last) {
      this.lost += lost - this.last.lost;
      this.all += all - this.last.all;
    }
    this.last = { lost, all };
  }

  /** The share of frames lost, or null when too few were counted. */
  get share() {
    return this.all < ENOUGH ? null : this.lost / this.all;
  }
}

/**
 * Hears about each clip as it ends. Two bad ones in a row bring the size down, and good ones bring
 * it back. Nothing is stored, so the next page load starts from the top.
 */
export class Judge {
  low = false;
  run = 0;
  /** Good clips wanted before trying the larger file again. It doubles, so a slow machine is not asked for ever. */
  want = 2;

  hear(share) {
    if (share === null) return;
    const turn = this.low ? share < 0.05 : share > 0.25;
    this.run = turn ? this.run + 1 : 0;
    if (this.run < (this.low ? this.want : 2)) return;
    if (this.low) this.want *= 2;
    this.low = !this.low;
    this.run = 0;
  }
}
