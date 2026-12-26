import assert from "node:assert/strict";
import test from "node:test";
import { createNarration } from "../js/narration.js";

function setup(t) {
  const starts = [];
  const frames = [];
  let audio;
  class AudioStub extends EventTarget {
    constructor() { super(); audio = this; }
    paused = true;
    currentTime = 0;
    HAVE_FUTURE_DATA = 3;
    readyState = 4;
    pause() { this.paused = true; }
    async play() { this.paused = false; starts.push(this.src); }
  }
  const globals = { Audio: AudioStub, document: new EventTarget(), requestAnimationFrame: cb => frames.push(cb) };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key]);
  }

  const guide = createNarration({ textContent: "" });
  return { guide, frames, starts, audio };
}

test("only the drawn screen speaks, even when navigating between draw and paint", async (t) => {
  const { guide, frames, starts, audio } = setup(t);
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
  assert.equal(audio.paused, false);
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
  assert.equal(audio.paused, true);
  assert.equal(guide.pendingCue, "send");
  assert.equal(guide.cueTime, 0);
  assert.equal(starts.length, 1);
});

test("hold scene actions through slow startup and buffering, but let the camera find its subject first", async (t) => {
  const { guide, frames, audio } = setup(t);
  let start;
  audio.play = () => new Promise(resolve => { start = resolve; });

  guide.setScreen("en", 6);
  assert.equal(guide.holdingScene, false);
  guide.pictureDrawn();
  frames.shift()();
  assert.equal(guide.holdingScene, true);
  start();
  await Promise.resolve();
  assert.equal(guide.holdingScene, false);

  audio.currentTime = 1.5;
  audio.readyState = 2;
  assert.equal(guide.cueTime, 1.5);
  assert.equal(guide.holdingScene, true);
  audio.readyState = audio.HAVE_FUTURE_DATA;
  assert.equal(guide.holdingScene, false);

  audio.readyState = 1;
  audio.error = new Error("network");
  audio.dispatchEvent(new Event("error"));
  assert.equal(guide.holdingScene, false);
  assert.equal(guide.waitingForEnd, false);
});

test("retrying blocked playback starts one recording and releases the scene", async (t) => {
  const { guide, frames, audio, starts } = setup(t);
  const play = audio.play;
  audio.play = async () => { throw new DOMException("gesture required", "NotAllowedError"); };
  guide.setScreen("es", 6);
  guide.pictureDrawn();
  frames.shift()();
  await Promise.resolve();
  assert.equal(guide.holdingScene, true);
  audio.play = play;
  document.dispatchEvent(new Event("click"));
  await Promise.resolve();
  assert.equal(guide.holdingScene, false);
  assert.equal(starts.length, 1);
  assert.match(starts[0], /\/es\/radio\.mp3$/);
});
