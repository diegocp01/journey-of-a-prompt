// The x-axis is a compressed route, in scene units. Both landings have
// the same beach, with separate ducts for all three illustrated cables.
export const DUCT_SPACING = .62;
export const CABLE_RADIUS = .15;
export const shoreX = x => Math.min(x, 380 - x);

function smooth(x, a, b) {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

const angle = x => Math.PI * (x - 130) / 120;
const deep = x => -14 * Math.sin(angle(x)) ** .7;
const slope = deep(136) * .7 * Math.PI / 120 / Math.tan(angle(136));

export function seaY(x) {
  const u = shoreX(x);
  if (u <= 127) return -.06 * smooth(u, 122, 127);
  if (u <= 130) return -.06 - .30 * ((u - 127) / 3) ** 2;
  if (u >= 136) return deep(u);
  // Match both heights and derivatives so no vertical lip is exposed as
  // the camera rises out of the water on the way to the data center.
  const t = (u - 130) / 6;
  return -.36 + (deep(136) + .36) * t * t * (3 - 2 * t)
    + 6 * t * (1 - t) * (-.2 * (1 - t) - slope * t);
}

export function cableOffset(x) {
  const u = shoreX(x);
  if (u < 130) return DUCT_SPACING + (1.05 - DUCT_SPACING) * smooth(u, 121, 130);
  return 1.05 + 5.95 * Math.sin(angle(u));
}

export function cableDistance(x, z) {
  if (x < 120 || x > 262) return Math.abs(z);
  return Math.min(Math.abs(z), Math.abs(Math.abs(z) - cableOffset(x)));
}

export function cableRoute(lane) {
  // Dense controls at the waterline and an almost flat tangent at each
  // landing. Match the center of the terrestrial cable inside each seal.
  const west = [120, 122, 124, 126, 127, 128.5, 130, 131.5, 133.5, 136, 139, 142];
  for (let x = 148; x < 190; x += 6) west.push(x);
  const east = west.map(x => 380 - x).reverse();
  return [...west, 190, ...east, 262].map(x => [
    x, seaY(x) + CABLE_RADIUS - (x === 120 || x === 262 ? .03 : .02), lane * cableOffset(x),
  ]);
}
