import assert from "node:assert/strict";
import { stat } from "node:fs/promises";
import test from "node:test";
import { narrationLines } from "../js/narration-lines.mjs";
import { cues, recapAt } from "../js/voice-cues.mjs";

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
