import assert from "node:assert/strict";
import test from "node:test";
import { createNarration } from "../js/narration.js";

test("only the drawn screen speaks, even when navigating between draw and paint", async (t) => {
  const starts = [];
  const frames = [];
  let paused = true;
  let audio;
  class AudioStub extends EventTarget {
    constructor() { super(); audio = this; }
    currentTime = 0;
    pause() { paused = true; }
    async play() { paused = false; starts.push(this.src); }
  }
  const globals = { Audio: AudioStub, document: new EventTarget(), requestAnimationFrame: cb => frames.push(cb) };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key]);
  }

  const guide = createNarration({ textContent: "" });
  guide.setScreen("en", 7);
  assert.equal(guide.pendingCue, "route");
  assert.equal(frames.length, 0);
  guide.pictureDrawn();
  guide.pictureDrawn();
  assert.equal(frames.length, 1);
  assert.deepEqual(starts, []);

  guide.setScreen("es", 7);
  frames.shift()();
  assert.deepEqual(starts, []);
  guide.pictureDrawn();
  frames.shift()();
  await Promise.resolve();
  assert.equal(paused, false);
  assert.equal(starts.length, 1);
  assert.match(starts[0], /\/es\/route\.mp3$/);
  audio.currentTime = 8.2;
  assert.equal(guide.cueTime, 8.2);
  audio.ended = true;
  audio.dispatchEvent(new Event("ended"));
  assert.equal(guide.cueTime, Infinity);

  guide.setScreen("es", 7); // Caption updates on the same screen.
  assert.equal(guide.pendingCue, null);
  guide.setScreen("es", 2);
  assert.equal(paused, true);
  assert.equal(guide.pendingCue, "send");
  assert.equal(guide.cueTime, 0);
  assert.equal(starts.length, 1);
});
