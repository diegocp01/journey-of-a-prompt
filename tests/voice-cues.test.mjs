import assert from "node:assert/strict";
import { stat } from "node:fs/promises";
import test from "node:test";
import { narrationLines } from "../js/narration-lines.mjs";
import { cues, fiberAt, recapAt } from "../js/voice-cues.mjs";

test("each of the 21 screens has a distinct local recording in both languages", async () => {
  assert.equal(narrationLines.length, 21);
  assert.equal(new Set(narrationLines.map(line => line.id)).size, 21);
  for (const { id, en, es } of narrationLines) {
    assert.ok(en.trim() && es.trim(), id);
    for (const language of ["en", "es"]) {
      const file = new URL(`../assets/narration/${language}/${id}.mp3`, import.meta.url);
      const info = await stat(file);
      assert.ok(info.isFile() && info.size > 0, file.href);
    }
  }
});

// Sample the recorded phrases, including the lead needed to dissolve to
// the cable map. Run the checks against playback time, not rendered frames.
for (const [lang, mobile, redLines, working, finished] of [
  ["en", 5.12, 8.56, 4.59, 7.92],
  ["es", 6.60, 8.68, 5.70, 10.06],
]) {
  test(lang + " shows the tower and red cable map with their spoken cues", () => {
    assert.ok(Math.abs(cues[lang].cellular - mobile) < .15);
    const lead = redLines - cues[lang].cables;
    assert.ok(lead > .3 && lead < .65);
  });

  test(lang + " holds the envelope at the computers, then brings it home", () => {
    const start = recapAt(lang, 0);
    assert.equal(start.phase, 0);
    assert.ok(start.progress < .1);
    assert.ok(recapAt(lang, 1).progress > start.progress);
    const waiting = recapAt(lang, working);
    assert.equal(waiting.phase, 1);
    assert.ok(waiting.progress > .9);
    assert.deepEqual(recapAt(lang, working + 1), waiting);
    const end = recapAt(lang, finished);
    assert.equal(end.phase, 2);
    assert.equal(end.progress, start.progress);
    assert.deepEqual(recapAt(lang, Infinity), end);
  });
}

for (const [lang, armor, signal, paris, city, money] of [
  ["en", 2.42, 7.82, 6.65, 3.80, 5.95],
  ["es", 2.50, 8.46, 11.06, 4.92, 7.58],
]) {
  test(lang + " opens the armor, shows the glass and follows the infrared signal", () => {
    const at = seconds => fiberAt(lang, seconds);
    assert.equal(at(0).phase, "byte");
    assert.equal(at(armor).phase, "armor");
    assert.equal(at(5).phase, "glass");
    assert.equal(at(signal).phase, "signal");
    assert.equal(at(0).peel, 0);
    assert.ok(at(armor).peel > 0 && at(armor).peel < at(4).peel);
    assert.equal(at(4).lasers, 0);
    assert.equal(at(5).peel, 1);
    assert.equal(at(5).lasers, 1);
    assert.equal(at(12).follow, 1);
    assert.deepEqual(at(Infinity), at(12));
  });

  test(lang + " reveals Paris and the two meanings of capital on the spoken words", () => {
    assert.ok(Math.abs(cues[lang].gpuAnswer - paris) < .15);
    assert.ok(Math.abs(cues[lang].city - city) < .15);
    assert.ok(Math.abs(cues[lang].money - money) < .15);
  });
}
