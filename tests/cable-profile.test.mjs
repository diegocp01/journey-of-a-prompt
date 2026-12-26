import assert from "node:assert/strict";
import test from "node:test";
import {
  CABLE_RADIUS, DUCT_SPACING, cableDistance, cableOffset, cableRoute, seaY
} from "../js/cable-profile.mjs";

const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-6, `${a} differs from ${b}`);

test("the cable follows a continuous shelf at both landings", () => {
  for (let x = 120; x <= 190; x += .125) {
    near(seaY(x), seaY(380-x));
    assert.ok(seaY(x) <= seaY(x-.125));
    near(cableOffset(x), cableOffset(380-x));
  }
  near(seaY(190), -14);
  // Check tangents where the beach, shallows and continental slope meet.
  const h = 1e-6;
  for (const x of [122, 127, 130, 136, 190]) {
    near((seaY(x)-seaY(x-h))/h, (seaY(x+h)-seaY(x))/h);
  }
});

test("each cable reaches its own duct without crossing or floating", () => {
  const [left, middle, right] = [-1, 0, 1].map(cableRoute);
  for (const [index, [x,y,z]] of middle.entries()) {
    if (index) assert.ok(middle[index-1][0] < x);
    assert.ok(y > seaY(x) && y < seaY(x) + CABLE_RADIUS);
    near(z, 0);
    const [a,b,c] = right[index];
    near(a, x);
    near(b, y);
    assert.ok(c > 2*CABLE_RADIUS);
    assert.deepEqual(left[index], [x,y,-c]);
    near(cableDistance(x, c), 0);
    near(cableDistance(x,-c), 0);
    near(cableDistance(x, c/2), c/2);
  }
  assert.deepEqual(right[0], [120, .12, DUCT_SPACING]);
  assert.deepEqual(right.at(-1), [262, .12, DUCT_SPACING]);
  near(cableDistance(119, DUCT_SPACING), DUCT_SPACING);
  near(cableDistance(263, DUCT_SPACING), DUCT_SPACING);
});
