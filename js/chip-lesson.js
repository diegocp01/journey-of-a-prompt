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

// A checkout-style label encodes the example ID in Code 39. The model uses the number.
function drawBarcode(canvas, id) {
  const digits = [0x034, 0x121, 0x061, 0x160, 0x031, 0x130, 0x070, 0x025, 0x124, 0x064];
  const patterns = [0x094, ...String(id).split('').map(digit => digits[Number(digit)]), 0x094];
  canvas.width = 20 + patterns.length * 16 - 1;
  canvas.height = 26;
  const ink = canvas.getContext('2d');
  ink.fillStyle = '#232323';
  let x = 10;
  for (const pattern of patterns) {
    for (let bit = 8; bit >= 0; bit--) {
      const width = pattern & (1 << bit) ? 3 : 1;
      if (bit % 2 === 0) ink.fillRect(x, 0, width, canvas.height);
      x += width;
    }
    x++;
  }
}

let tokenKeys = [];
function tokenDiagram(ui, onSelect) {
  const pieces = node('div', 'token-pieces');
  pieces.setAttribute('role', 'group');
  pieces.setAttribute('aria-label', ui.chipLesson.pieces);
  const ticket = node('div', 'token-ticket');
  ticket.setAttribute('aria-live', 'polite');
  ticket.setAttribute('aria-atomic', 'true');
  const word = node('strong', 'token-value');
  const id = node('span', 'token-number');
  const bars = node('canvas', 'token-bars');
  bars.setAttribute('aria-hidden', 'true');
  ticket.append(word, bars, node('span', 'token-id-label', ui.chipLesson.id), id);
  tokenKeys = ui.tokens.map((token, i) => {
    const button = node('button', 'token-key', token.word);
    button.type = 'button';
    button.addEventListener('click', () => select(i));
    pieces.append(button);
    return button;
  });
  function select(index) {
    const token = ui.tokens[index];
    tokenKeys.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    word.textContent = token.word;
    id.textContent = token.id;
    drawBarcode(bars, token.id);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      ticket.animate([{opacity:.65, translate:'0 -6px'}, {opacity:1, translate:'0 0'}], {duration:200, easing:'ease-out'});
    }
    onSelect(index);
  }
  select(3);
  const diagram = node('div', 'token-diagram');
  diagram.append(pieces, ticket);
  return diagram;
}

const corner = new Vector3();
// Native buttons track the visible 3D pieces, including during camera motion and resizing.
export function layoutTokenControls(tokens, camera) {
  let bottom = 0;
  tokenKeys.forEach((button, i) => {
    const piece = tokens[i], halfWidth = piece.userData.w / 2;
    corner.set(-halfWidth, .4, .16).applyMatrix4(piece.matrixWorld).project(camera);
    const left = (corner.x + 1) * innerWidth / 2, top = (1 - corner.y) * innerHeight / 2;
    corner.set(halfWidth, -.4, .16).applyMatrix4(piece.matrixWorld).project(camera);
    const width = (corner.x + 1) * innerWidth / 2 - left, base = (1 - corner.y) * innerHeight / 2;
    const hitWidth = Math.max(44, width), height = Math.max(44, base - top);
    Object.assign(button.style, {
      left: (left + (width - hitWidth) / 2) + 'px',
      top: ((top + base - height) / 2) + 'px',
      width: hitWidth + 'px',
      height: height + 'px'
    });
    bottom = Math.max(bottom, (top+base+height)/2);
  });
  lesson.style.setProperty('--ticket-top', (bottom + 14)+'px');
}

export function showChipLesson(ui, mode, onSelect) {
  lesson.classList.remove('answered');
  lesson.dataset.mode = mode;
  lesson.replaceChildren(mode === 'gpu' ? chipDiagram(ui) : tokenDiagram(ui, onSelect));
  lesson.hidden = false;
  document.body.classList.toggle('chip-lesson-open', mode === 'gpu');
}

export function hideChipLesson() {
  tokenKeys = [];
  lesson.hidden = true;
  document.body.classList.remove('chip-lesson-open');
}
