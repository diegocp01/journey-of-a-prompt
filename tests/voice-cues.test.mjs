import assert from "node:assert/strict";
import { stat } from "node:fs/promises";
import test from "node:test";
import { narrationLines } from "../js/narration-lines.mjs";
import { appCopy } from "../js/copy.js";
import { cues, fiberAt, introAt, predictionAt, recapAt, tokensAt, routeAt, shoreAt, replyAt } from "../js/voice-cues.mjs";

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

for (const [lang, send, crossing, arrival, reply, home] of [
  ["en", 1.90, 5.70, 7.60, 8.80, 10.70],
  ["es", 1.75, 6.00, 8.45, 10.10, 12.80],
]) {
  test(lang + " opens on ChatGPT, previews the cable, then brings the reply back", () => {
    const at = time => introAt(lang, time);
    const { introTitle, introSay } = appCopy[lang];
    assert.match(introTitle, /ChatGPT/);
    assert.match(narrationLines[0][lang].split("?")[0], /ChatGPT/);
    assert.match(introSay.phone, /example|ejemplo/);
    assert.match(introSay.phone, /20 (seconds|segundos)/);
    assert.equal(at(0).phase, "phone");
    assert.equal(at(0).progress, 0);
    assert.ok(at(send).tap > 0 && at(send).tap < 1);
    assert.equal(at(crossing).phase, "ocean");
    assert.ok(at(crossing).overWater > .95 && at(crossing).atCenter === 0);
    assert.ok(at(crossing).progress > .5 && at(crossing).progress < .8);
    assert.equal(at(arrival).phase, "center");
    assert.equal(at(arrival).atCenter, 1);
    assert.equal(at(reply).phase, "reply");
    assert.ok(at(reply).progress < at(arrival).progress);
    assert.equal(at(home).progress, 0);
    assert.equal(at(home).pullback, 1);
    assert.deepEqual(at(Infinity), at(home));
  });
}

// Sample the recorded phrases, including the lead needed to dissolve to
// the cable map. Run the checks against playback time, not rendered frames.
for (const [lang, mobile, redLines, working, finished] of [
  ["en", 5.12, 7.12, 4.59, 7.92],
  ["es", 6.60, 8.46, 5.70, 10.06],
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

for (const [lang, water, inside, armor, glass, signal, city, money, france] of [
  ["en", 4.80, 6.32, 8.10, 9.65, 13.15, 3.80, 5.95, 7.14],
  ["es", 5.82, 7.55, 9.22, 10.90, 14.70, 4.92, 7.58, 8.28],
]) {
  const at = seconds => fiberAt(lang, seconds);
  test(lang + " follows the cable across the beach and underwater before magnifying it", () => {
    assert.equal(at(0).phase, "shore");
    assert.equal(at(0).beach, 0);
    assert.equal(at(0).dive, 0);
    assert.equal(at(water - 1.1).dive, 0);
    assert.equal(at(water).beach, 1);
    assert.ok(at(water).dive > .3 && at(water).dive < .65);
    assert.equal(at(water).zoom, 0);
    const approach = at(water + .95);
    assert.equal(approach.phase, "shore");
    assert.ok(approach.dive > at(water).dive);
    assert.ok(approach.zoom > 0 && approach.zoom < 1);
    const close = at(inside);
    assert.equal(close.dive, 1);
    assert.equal(close.zoom, 1);
    assert.equal(close.phase, "inside");
    assert.equal(close.orbit, 0);
    assert.equal(close.peel, 0);
  });

  test(lang + " opens the armor, shows the glass and follows the infrared signal", () => {
    assert.equal(at(armor).phase, "armor");
    assert.ok(at(armor).peel > 0 && at(armor).peel < at(glass).peel);
    assert.equal(at(armor).lasers, 0);
    assert.equal(at(glass).phase, "glass");
    assert.equal(at(glass + 1.8).peel, 1);
    assert.equal(at(glass + 1.8).lasers, 1);
    assert.equal(at(signal).phase, "signal");
    assert.equal(at(20).follow, 1);
    assert.deepEqual(at(Infinity), at(20));
  });

  test(lang + " shows the two meanings of capital on the spoken words, and keeps the answer for later", () => {
    assert.doesNotMatch(narrationLines.find(clip => clip.id === "gpu")[lang], /Par[ií]s/);
    assert.ok(Math.abs(cues[lang].city - city) < .15);
    assert.ok(Math.abs(cues[lang].money - money) < .15);
    // On the next screen the money leaves when the guide says France settles it.
    assert.ok(Math.abs(cues[lang].settled - france) < .15);
  });
}

for (const [lang, pieces, numbers, reading, definition, digits] of [
  ["en", 2.5, 3.8, 6.1, 8.2, "nine zero two nine"],
  ["es", 3.8, 5.6, 8.5, 11.5, "nueve, cero, dos, nueve"]
]) {
  test(lang + " shows the whole prompt, the pieces, then the numbers before naming a token", () => {
    const at = t => tokensAt(lang, t);
    const line = narrationLines.find(clip => clip.id === "tokens")[lang];
    const split = appCopy[lang].subs[0];
    assert.equal(at(0).split, 0);
    assert.equal(at(pieces).split, 1);
    assert.equal(at(pieces).reveal, 0);
    assert.equal(at(numbers).phase, "numbers");
    assert.ok(at(numbers).reveal > 0 && at(numbers).reveal < 1);
    assert.equal(at(reading).reveal, 1);
    assert.equal(at(reading).example, true);
    assert.equal(appCopy[lang].tokens.find(t => t.word === "capital").id, 9029);
    assert.ok(line.includes(digits) && line.indexOf(digits) < line.indexOf("token"));
    assert.doesNotMatch(split.say + split.numbers, /token/i);
    assert.match(split[at(definition).phase], /token/i);
    assert.equal(at(definition).example, false);
    assert.deepEqual(at(Infinity), at(definition));
  });
}

for (const [lang, context, layers, math, comma, reuse, last] of [
  ["en", 6.30, 3.75, 6.35, 2.32, 5.93, 12.46],
  ["es", 7.10, 5.25, 8.35, 2.44, 6.49, 14.48],
]) {
  const at = (screen, seconds) => predictionAt(lang, screen, seconds);
  const reply = appCopy[lang].replyTokens;

  test(lang + " explains training before the choice, then sends Paris through the layers", () => {
    assert.equal(at("scores", context - .01).phase, "say");
    assert.equal(at("scores", context).phase, "context");
    assert.equal(at("predict", 0).progress, 0);
    assert.equal(at("predict", layers).phase, "layers");
    assert.equal(at("predict", math).phase, "math");
    const end = at("predict", Infinity);
    assert.equal(end.progress, 1);
    assert.equal(end.count, 1);
    assert.equal(end.input, 0);
    assert.equal(at("loop", comma - .01).count, 1);
    assert.equal(at("loop", comma).phase, "comma");
    assert.equal(at("loop", comma).count, 2);
    assert.ok(at("loop", comma + .5).feedback > 0);
    assert.equal(at("loop", comma + 1).input, 1);
    assert.equal(at("loop", reuse).phase, "reuse");
  });

  test(lang + " feeds each result back as the next input until the final period", () => {
    const inputs = new Set(), outputs = new Set();
    for (let frame = 0; frame <= Math.ceil(last * 30); frame++) {
      const {input, count, progress} = at("loop", frame / 30);
      assert.ok(progress >= 0 && progress <= 1);
      inputs.add(input);
      assert.ok(count === input + 1 || count === input + 2);
      if (count === input + 2) {
        assert.equal(progress, 1);
        outputs.add(count - 1);
      }
    }
    const indices = reply.map((_, i) => i);
    assert.deepEqual([...inputs], indices.slice(0, -1));
    assert.deepEqual([...outputs], indices.slice(1));
    assert.equal(at("loop", last - .01).count, reply.length - 1);
    const end = at("loop", last);
    assert.equal(end.phase, "complete");
    assert.equal(end.count, reply.length);
    assert.equal(end.feedback, 0);
    assert.deepEqual(at("loop", Infinity), end);
  });
}

for (const [lang, icon, florida, ny, shore, unlock, numbers, answer] of [
  ["en", 1.2, 8.6, 11.3, 3.6, 1.1, 2.7, 4.6],
  ["es", 1.8, 9.9, 13.3, 4.5, 1.2, 3.4, 5.0],
]) {
  test(lang + " draws attention to the location named by the narrator", () => {
    assert.ok(icon < cues[lang].router && cues[lang].router < cues[lang].cellular);
    assert.equal(routeAt(lang, 5), null);
    assert.equal(routeAt(lang, florida).pin, 0);
    assert.equal(routeAt(lang, ny).pin, 1);
    assert.equal(routeAt(lang, Infinity), null);
    assert.equal(shoreAt(lang, 0), 0);
    assert.ok(shoreAt(lang, 2) < .12);
    assert.ok(shoreAt(lang, shore) > .25 && shoreAt(lang, shore) < .4);
    assert.equal(shoreAt(lang, Infinity), 1);
  });

  test(lang + " connects the open lock to the first byte before revealing the full reply", () => {
    assert.equal(replyAt(lang, 0), "sealed");
    assert.equal(replyAt(lang, unlock), "unlocked");
    assert.equal(replyAt(lang, numbers), "bytes");
    assert.equal(replyAt(lang, answer), "read");
    assert.equal(replyAt(lang, Infinity), "read");
    assert.equal(new TextEncoder().encode(appCopy[lang].answer[0])[0], 0b01010000);
  });
}
