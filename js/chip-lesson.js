import {Vector3} from 'three';
import {dieSurface} from './silicon.js';
// These two stops share the tour's actual prompt, prediction and example token IDs.
const lesson = document.getElementById('chipLesson');

function node(tag, className, text) {
  const el = document.createElement(tag);
  el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function flowArrow() {
  const arrow = node('i', 'chip-arrow');
  arrow.setAttribute('aria-hidden', 'true');
  return arrow;
}

function chipDiagram(ui) {
  const copy = ui.chipLesson;
  const flow = node('div', 'chip-flow');
  const prompt = node('div', 'chip-prompt');
  prompt.append(node('span', 'chip-label', copy.prompt));
  const quote = node('p', 'chip-quote');
  ui.promptLines.forEach((line, i) => {
    if (i) quote.append(' ');
    quote.append(node('span', '', line));
  });
  prompt.append(quote);

  const process = node('div', 'chip-process');
  const housing = node('div', 'chip-package');
  housing.setAttribute('aria-hidden', 'true');
  const face = node('div', 'chip-face');
  face.append(node('span', 'chip-engraving', ui.labels.gpu));
  const die = node('div', 'chip-die');
  const silicon = dieSurface();
  silicon.className = 'chip-core';
  die.append(silicon);
  face.append(die);
  housing.append(face);
  process.append(housing, node('strong', 'chip-sr', ui.labels.gpu), node('span', 'chip-process-caption', copy.lane));

  const result = node('div', 'chip-result');
  result.append(node('span', 'chip-label', copy.next), node('strong', 'chip-prediction', ui.choices[0].word));
  flow.append(prompt, flowArrow(), process, flowArrow(), result);
  return flow;
}

// Keep each number with its word. The plain-text prompt separates into the
// same 3D pieces that stay on screen for the next two lessons.
let pairs = [], selected = -1, example = -1, split = 0;
function tokenDiagram(ui) {
  const diagram = node('div', 'token-diagram');
  diagram.setAttribute('role', 'group');
  diagram.setAttribute('aria-label', ui.chipLesson.pieces);
  const phrase = node('div', 'token-phrase');
  phrase.setAttribute('aria-hidden', 'true');
  diagram.append(phrase);
  selected = -1;
  example = ui.tokens.findIndex(t => t.word === 'capital');
  pairs = ui.tokens.map((token, i) => {
    const word = node('span', '', token.word);
    if (i) phrase.append(' ');
    phrase.append(word);
    const button = node('button', 'token-key');
    button.type = 'button';
    button.setAttribute('aria-label', ui.chipLesson.pair(token));
    button.style.setProperty('--ink', token.color);
    const arrow = node('i', 'token-arrow');
    arrow.setAttribute('aria-hidden', 'true');
    const number = node('span', 'token-number', token.id);
    button.append(arrow, number);
    button.addEventListener('click', () => { selected = selected === i ? -1 : i; });
    diagram.append(button);
    return {button, word, number};
  });
  return diagram;
}

const clamp = value => Math.max(0, Math.min(1, value));
export function updateTokenLesson(tokens, centers, y, stacked, cue, still) {
  split = still ? Number(cue.split >= .5) : cue.split;
  const focus = selected >= 0 ? selected : cue.example ? example : -1;
  const grow = clamp((split - .62) / .38);
  lesson.classList.toggle('stacked', stacked);
  pairs.forEach(({button, number}, i) => {
    const piece = tokens[i];
    const active = focus === i;
    // On phones the same five tiles form a column beside the numbers.
    piece.position.set(stacked ? -1.3 : centers[i], stacked ? 3.6 + (2-i)*1.19 : y, 0);
    piece.visible = grow > 0;
    const scale = (stacked ? 1.12 : 1) * (active ? 1.09 : 1);
    piece.scale.set(scale * (.86 + .14*grow), scale * Math.max(.001,grow), scale);
    piece.userData.body.material.emissiveIntensity = active ? .55 : .2;
    const shown = still ? Number(cue.reveal > 0) : clamp(cue.reveal * 2.3 - i * .32);
    if (button.disabled !== (shown < 1)) button.disabled = shown < 1;
    button.style.opacity = shown;
    if (button.getAttribute('aria-pressed') !== String(active)) button.setAttribute('aria-pressed', String(active));
    button.classList.toggle('muted', focus >= 0 && !active);
    number.style.translate = still ? '' : '0 ' + ((shown-1)*8) + 'px';
  });
}

const corner = new Vector3();
// Project the face after Three updates the matrices. The whole pair is one
// native button, so the word, arrow and number all work as tap targets.
export function layoutTokenControls(tokens, camera) {
  const stacked = lesson.classList.contains('stacked');
  pairs.forEach(({button, word}, i) => {
    const piece = tokens[i], halfWidth = piece.userData.w / 2;
    corner.set(-halfWidth, .4, .16).applyMatrix4(piece.matrixWorld).project(camera);
    const left = (corner.x + 1) * innerWidth / 2, top = (1 - corner.y) * innerHeight / 2;
    corner.set(halfWidth, -.4, .16).applyMatrix4(piece.matrixWorld).project(camera);
    const right = (corner.x + 1) * innerWidth / 2, base = (1 - corner.y) * innerHeight / 2;
    const x = (left + right)/2, y = (top + base)/2;
    if (split < 1) {
      // offsetLeft/Top ignore the transform. The phrase is centered at
      // the middle of the viewport, independently of the 3D camera.
      const line = word.parentElement;
      const dx = x - (innerWidth - line.offsetWidth)/2 - word.offsetLeft - word.offsetWidth/2;
      const dy = y - innerHeight*.53 - word.offsetTop + (line.offsetHeight-word.offsetHeight)/2;
      const travel = clamp(split/.74);
      word.style.translate = dx*travel + 'px ' + dy*travel + 'px';
    }
    word.style.opacity = clamp((.73-split)/.14);
    const width = Math.max(44,right-left), height = Math.max(44,base-top);
    Object.assign(button.style, {
      left: (x-width/2)+'px',
      top: (y-height/2)+'px',
      width: stacked ? '' : width+'px',
      height: stacked ? height+'px' : '',
      paddingTop: stacked ? '' : height+'px',
      paddingLeft: stacked ? width+'px' : ''
    });
  });
}

export function showChipLesson(ui, mode) {
  lesson.classList.remove('answered');
  lesson.dataset.mode = mode;
  lesson.replaceChildren(mode === 'gpu' ? chipDiagram(ui) : tokenDiagram(ui));
  lesson.hidden = false;
  document.body.classList.toggle('chip-lesson-open', mode === 'gpu');
}

export function hideChipLesson() {
  pairs = [];
  lesson.classList.remove('stacked');
  lesson.hidden = true;
  document.body.classList.remove('chip-lesson-open');
}
