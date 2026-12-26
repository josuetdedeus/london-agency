// The address of a photograph at the size a page needs. The pages and the scripts both use this.
const WIDTHS = [480, 600, 750, 940, 1180, 1470, 1840, 2300, 2880, 3400, 3840];
/** Chrome may take the next file down when it is close. This much over the true size keeps that one large enough. */
const SPARE = 1.13;

/** "keep" names the side to crop towards and the shape of the part worth keeping. "rect" is one fixed part. */
export const shape = ({ rect, keep, ratio: own }, ratio) => rect ? own : !keep ? ratio : Math[["left", "right"].includes(keep.crop) ? "min" : "max"](ratio, keep.ratio);
/** The widest this crop can be before the library would have to enlarge it. */
export const widest = (photo, ratio) => Math.floor(photo.width * (photo.rect ? Number(photo.rect.split(",")[2]) : Math.min(1, ratio / photo.ratio)));

/**
 * :param ratio: Width over height of the crop.
 * :param fill: The space it covers, as [width in vw, height in vh], and the same two for a phone.
 * :returns: What an img needs. A picture that covers a tall space is wider than the space, and sizes says so.
 */
export function source(photo, ratio, [wide, high, phoneWide = 100, phoneHigh = high]) {
  ratio = shape(photo, ratio);
  const quality = wide >= 90 ? 85 : 75;
  const crop = photo.keep ? `&crop=${photo.keep.crop}` : "";
  const at = w => photo.rect ? `${photo.url}?auto=format&rect=${photo.rect}&w=${w}&q=${quality}` : `${photo.url}?auto=format&fit=crop&w=${w}&h=${Math.round(w / ratio)}${crop}&q=${quality}`;
  const most = widest(photo, ratio);
  const widths = [...WIDTHS.filter(w => w < most - 40), Math.min(most, WIDTHS.at(-1))];
  const mid = widths.find(w => w > 1400) ?? widths.at(-1);
  // A picture inside a frame is a little taller than it, so that it can drift.
  const size = (w, h) => `max(${Math.ceil(w * SPARE)}vw, ${Math.ceil(h * 1.12 * ratio * SPARE)}vh)`;
  return { src: at(mid), srcset: widths.map(w => `${at(w)} ${w}w`).join(", "), sizes: `(max-width: 860px) ${size(phoneWide, phoneHigh)}, ${size(wide, high)}`, width: mid, height: Math.round(mid / ratio) };
}
