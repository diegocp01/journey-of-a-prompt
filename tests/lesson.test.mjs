import assert from "node:assert/strict";
import test from "node:test";
import { appCopy } from "../js/copy.js";

// Independent fixtures from encoding the complete strings with o200k_base.
// The space before every word except the first belongs to the token after it.
const ids = {
  en: [976, 9029, 328, 10128, 382],
  es: [4579, 9029, 334, 72774, 878],
};

for (const [language, lesson] of Object.entries(appCopy)) {
  test(language + " shows exactly the bytes sent from the keyboard", () => {
    assert.equal(lesson.promptLines.join(" "), lesson.prompt);
    assert.equal(new TextDecoder().decode(lesson.bytes), lesson.prompt);
    // The cursor and one-byte teaching tiles require the single-byte example.
    assert.equal(lesson.bytes.length, lesson.prompt.length);
    assert.equal(lesson.bytes.length, 24);
    const [opening, example, [bits]] = lesson.stops[0].beats[0][1];
    const f = lesson.bytes[lesson.prompt.indexOf("F")].toString(2).padStart(8, "0");
    assert.ok(opening.includes("8 bits"));
    assert.ok(example.includes(f));
    assert.equal(Number(bits), lesson.bytes.length * 8);
  });

  test(language + " uses the example vocabulary and only shows available context", () => {
    assert.equal(lesson.tokens.map(t => t.word).join(" "), lesson.prompt);
    assert.deepEqual(lesson.tokens.map(t => t.id), ids[language]);
    assert.equal(lesson.relations.length, lesson.tokens.length);
    lesson.relations.forEach(({lines}, target) => {
      for (const {from} of lines) assert.ok(from >= 0 && from <= target);
    });
  });

  test(language + " accounts for all probability mass and appends the illustrated winner", () => {
    const {choices, answer} = lesson;
    assert.equal(choices.reduce((sum, row) => sum + row.percent, 0), 100);
    assert.ok(choices.every(row => row.percent > 0 && row.percent <= choices[0].percent));
    assert.equal(lesson.replyTokens[0], " " + choices[0].word);
    assert.equal(lesson.replyTokens.join(""), " " + answer.join(" "));
  });

  test(language + " predicts the comma and period separately in the o200k_base example", () => {
    const expected = language === "en"
      ? [" Paris", ",", " the", " City", " of", " Light", "."]
      : [" París", ",", " la", " Ciudad", " de", " la", " Luz", "."];
    assert.deepEqual(lesson.replyTokens, expected);
  });
}
