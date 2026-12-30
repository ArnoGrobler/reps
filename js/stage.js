// What fills the workout screen behind the controls: the 3D man doing the exercise. Exercises he
// has not learned yet show a still from their video, or the equipment icon if there is no clean one.

import { icon } from './icons.js';
import { EX, EQUIP_ICON, mainEquip } from './data.js';
import { exercisePhoto } from './photos.js';
import { loadZoom, saveZoom } from './store.js';
import { hasFigure, bothSides, loadModel, createFigure } from './figure.js';

let box = null;       // the .ws-stage element while a workout is on screen
let fig = null;       // the running figure, once its files are in
let making = null;
let shown = '';       // exercise on the stage
let frame = { top: 0.2, bottom: 0.7, left: 0, right: 1 };   // where he may stand, as fractions of the stage
let spin = 0;         // degrees the user has turned him
let { zoom = 1, pan = [0, 0] } = loadZoom() || {};   // how close the user has come, and where to (in halves of the stage, x to the right, y up); kept until they change it
let saving = 0;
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
  box.classList.toggle('mirror', mirror && !bothSides(exId));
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
  const px = box?.parentElement.clientHeight || 0;
  box?.parentElement.style.setProperty('--head', `${Math.round(frame.top * px)}px`); box?.parentElement.style.setProperty('--foot', `${Math.round((1 - frame.bottom) * px)}px`);
  still(shown, !!shown && hasFigure(shown) && !fig && !making);
}

/** Drag sideways to look at him from another side. */
export function rotate(degrees) { spin += box?.classList.contains('mirror') ? -degrees : degrees; }

/** Swipe up to come closer, down to step back; the spot under the finger (x, y on the screen) stays where it is. */
export function zoomBy(times, x, y) {
  if (!fig || !box || !hasFigure(shown)) return;
  const r = box.getBoundingClientRect(), to = Math.min(3.5, Math.max(0.7, zoom * times)), k = to / zoom, near = Math.max(0, to - 1);
  const at = [(x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2]; if (box.classList.contains('mirror')) at[0] = -at[0];
  const mid = [frame.left + frame.right - 1, 1 - frame.top - frame.bottom], half = [frame.right - frame.left, frame.bottom - frame.top];
  pan = pan.map((p, i) => { const a = at[i] - mid[i], v = a - (a - p) * k; return Math.min(near * half[i], Math.max(-near * half[i], v)); });   // from full size down he is centred again
  zoom = to;
  clearTimeout(saving); saving = setTimeout(() => saveZoom({ zoom, pan }), 300);
}

/** Draw him `phase` reps into the set (3.25 = a quarter into the fourth). */
export function draw(phase, sec) {
  if (!fig || !box || !hasFigure(shown)) return;
  const now = `${phase.toFixed(4)} ${spin.toFixed(1)} ${zoom.toFixed(3)} ${pan.map((v) => v.toFixed(3))} ${box.clientWidth}x${box.clientHeight}`;
  if (now === lastDraw) return;   // paused: leave the picture as it is
  lastDraw = now;
  box.classList.toggle('near', zoom > 1.02);
  fig.draw(phase, { turn: spin, fit: frame, zoom, pan, sec });
}
