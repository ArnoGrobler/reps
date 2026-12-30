// What fills the workout screen behind the controls: the 3D man doing the exercise. Exercises he
// has not learned yet show a still from their video, or the equipment icon if there is no clean one.

import { icon } from './icons.js';
import { EX, EQUIP_ICON, mainEquip } from './data.js';
import { exercisePhoto } from './photos.js';
import { hasFigure, loadModel, createFigure } from './figure.js';

let box = null;       // the .ws-stage element while a workout is on screen
let fig = null;       // the running figure, once its files are in
let making = null;
let shown = '';       // exercise on the stage
let frame = { top: 0.2, bottom: 0.7, left: 0, right: 1 };   // where he may stand, as fractions of the stage
let spin = 0;         // degrees the user has turned him
let lastDraw = '';

/** Fetch the model early, while the user is still choosing how to train. */
export const preload = (exIds) => { if (exIds.some(hasFigure)) loadModel().catch(() => {}); };

export function mount(el) {
  if (box === el) return;
  unmount();
  box = el;
  box.innerHTML = '<div class="ws-still" hidden></div><canvas class="ws-man" aria-hidden="true"></canvas>';
}

export function unmount() {
  fig?.destroy();
  box = fig = making = null;
  shown = lastDraw = '';
  spin = 0;
}

function start() {
  if (fig || making || !box) return;
  const mine = box, canvas = box.querySelector('canvas');
  making = createFigure(canvas).then((f) => {
    if (box !== mine) { f.destroy(); return; }
    fig = f; lastDraw = '';
    if (shown) fig.setMove(shown);
    canvas.classList.add('is-in');
  }).catch(() => { if (box === mine) still(shown, true); });   // no WebGL, or the files did not load
}

function still(exId, instead = false) {
  const el = box?.querySelector('.ws-still');
  if (!el) return;
  const use = exId && (instead || !hasFigure(exId));
  el.hidden = !use;
  if (!use) return;
  const top = frame.top * box.clientHeight, height = (frame.bottom - frame.top) * box.clientHeight;
  const width = (frame.right - frame.left) * box.clientWidth, photo = exercisePhoto(exId, width / height);
  el.style.cssText = `top:${top}px;height:${height}px;left:${frame.left * 100}%;right:${(1 - frame.right) * 100}%;${photo}`;
  el.classList.toggle('no-photo', !photo);
  el.innerHTML = photo ? '' : icon(EQUIP_ICON[mainEquip(EX[exId])] || 'dumbbell');
}

/** Put an exercise on the stage. mirror: he works the other side. */
export function show(exId, { mirror = false } = {}) {
  if (!box) return;
  const canvas = box.querySelector('canvas');
  box.classList.toggle('mirror', mirror);
  if (exId === shown) return;
  shown = exId; lastDraw = '';
  canvas.hidden = !hasFigure(exId);
  still(exId);
  if (!hasFigure(exId)) return;
  if (fig) fig.setMove(exId); else start();
}

/** Where on the stage he fits: under the header, above the number. */
export function place(space) {
  frame = space;
  lastDraw = '';
  still(shown, !!shown && hasFigure(shown) && !fig && !making);
}

/** Drag sideways to look at him from another side. */
export function rotate(degrees) { spin += box?.classList.contains('mirror') ? -degrees : degrees; }

/** Draw him `phase` reps into the set (3.25 = a quarter into the fourth). */
export function draw(phase, sec) {
  if (!fig || !box || !hasFigure(shown)) return;
  const now = `${phase.toFixed(4)} ${spin.toFixed(1)} ${box.clientWidth}x${box.clientHeight}`;
  if (now === lastDraw) return;   // paused: leave the picture as it is
  lastDraw = now;
  fig.draw(phase, { turn: spin, fit: frame, sec });
}
