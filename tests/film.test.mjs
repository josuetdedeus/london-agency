// Which file of a clip is played, and when that changes. The browser's part is in tests/browser/motion.test.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Judge, Meter, sizeFor } from "../site/js/film-size.js";

const box = (clientWidth, clientHeight) => ({ clientWidth, clientHeight });

test("a desk never goes below 2560, whatever is measured", () => {
  for (const [wide, high] of [[1000, 700], [1280, 720], [1536, 730], [1920, 1080], [2560, 1440]]) {
    for (const dense of [1, 1.25, 2]) {
      assert.equal(sizeFor(box(wide, high), { dense, wide }), "uhd", `${wide} at ${dense}, full width`);
      for (const slow of [false, true]) {
        for (const low of [false, true]) {
          for (const width of [wide, wide / 2, wide / 4]) assert.notEqual(sizeFor(box(width, high), { dense, wide, slow, low }), "hd", `${width} of ${wide} at ${dense}`);
        }
      }
    }
  }
});

test("a phone starts at 2560 for a full screen, and goes one size down when it must", () => {
  assert.equal(sizeFor(box(390, 844), { dense: 3, wide: 390 }), "qhd");
  assert.equal(sizeFor(box(390, 844), { dense: 3, wide: 390, low: true }), "hd");
  assert.equal(sizeFor(box(195, 844), { dense: 3, wide: 390 }), "hd");
});

/** One clip of six seconds, read ten times a second. bad(second) is the share of frames lost at that moment. */
function clip(bad, steady = () => true) {
  const meter = new Meter();
  let [lost, all] = [0, 0];
  for (let i = 0; i <= 60; i += 1) {
    const time = i / 10;
    all += 3;
    lost += 3 * bad(time);
    meter.read({ steady: steady(time), time: 100 + time, lost, all });
  }
  return meter.share;
}

test("frames lost while a clip starts, or while nobody is looking, are not counted", () => {
  // As it was seen: 31 of 158 frames went at the start, and none after.
  assert.equal(clip(time => (time < 1.9 ? 0.6 : 0)), 0);
  // The tab was hidden, or the page was loading, from the second second to the fourth. The count waits two seconds again.
  assert.equal(clip(time => (time > 1 && time < 4 ? 1 : 0), time => time < 1 || time >= 2.5), 0);
  assert.equal(clip(() => 1, () => false), null);
  assert.ok(Math.abs(clip(() => 0.4) - 0.4) < 0.01);
});

test("two bad clips in a row bring the size down, and good ones bring it back", () => {
  const judge = new Judge();
  const after = (...shares) => { shares.forEach(share => judge.hear(share)); return judge.low; };
  assert.equal(after(0.6), false, "one bad clip");
  assert.equal(after(0, 0.6), false, "two that are not in a row");
  assert.equal(after(null, 0.25), false, "a quarter is not more than a quarter");
  assert.equal(after(0.3, 0.3), true, "two in a row");
  assert.equal(after(0), true, "one good clip");
  assert.equal(after(0), false, "two good clips");
  // A machine that fails again is asked less often.
  assert.equal(after(0.5, 0.5), true);
  assert.equal(after(0, 0, 0), true);
  assert.equal(after(0), false);
});
