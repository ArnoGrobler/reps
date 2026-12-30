// Workout mode.
// Timed: get-ready countdown → work (rep counter or countdown) → rest → … hands-free.
// Own pace: sets wait for you (tap Done); rests between them count down and move on by themselves.
// Finishing marks the day complete.
// The session survives minimising (bottom accessory) and page reloads (resumes paused).

import { icon } from './icons.js';
import { esc, alertDialog, openSheet, closeSheet, toast, sheetOpen } from './ui.js';
import { EX, perSideAmount } from './data.js';
import { fmtDuration, fmtMinutes, relativeLabel, todayKey } from './dates.js';
import { getState, update, getDay, loadSession, saveSession } from './store.js';
import { flatten, countExercises, estimateSeconds } from './generator.js';
import { exerciseView } from './views/library.js';
import * as cue from './audio.js';
import * as stage from './stage.js';

let S = null;        // active session
let el = null;       // cover element while visible
let loopId = 0;
let intervalId = 0;

const settings = () => getState().settings;
const soundOn = () => settings().sound && !settings().muted;
const voiceOn = () => settings().voice && !settings().muted;
const now = () => Date.now();
const resting = () => S.steps[S.i]?.kind === 'rest';
/** Rests always count down; in timed mode every phase does. */
const onPhaseClock = () => S.mode === 'timed' || resting();
const countdownRunning = () => onPhaseClock() || !!S.pacedEndsAt;
const workLeftAfter = (i) => S.steps.slice(i + 1).some((x) => x.kind === 'work');
/** Workout time is wall-clock time since you started: pauses count too. */
const elapsedMs = () => (S?.startedAt ? Math.max(0, now() - S.startedAt) : 0);

/* ---------- Session lifecycle ---------- */

export async function startWorkout(key) {
  if (S && S.key !== key && S.phase !== 'select' && S.phase !== 'done') {
    const v = await alertDialog({
      title: 'A workout is in progress',
      message: `You have “${S.title}” going. Open it, or end it and start this one?`,
      actions: [{ label: 'Open Current', value: 'open', style: 'filled' }, { label: 'End & Start New', value: 'new', style: 'danger' }, { label: 'Cancel', value: null, style: 'gray' }],
    });
    if (v === 'open') { show(); return; }
    if (v !== 'new') return;
    clearSession();
  }
  if (S && S.key === key && S.phase !== 'done') { show(); return; }
  const day = getDay(key);
  if (!day || day.type !== 'workout') return;
  S = { key, title: day.title, phase: 'select', mode: null, steps: [], i: 0, paused: false, startedAt: 0 };
  show();
}

function begin(mode) {
  const day = getDay(S.key);
  cue.unlock();
  const all = flatten(day, EX);
  S.mode = mode;
  S.steps = all;   // own pace keeps the rests; only the sets are untimed
  S.i = 0;
  S.startedAt = now();
  S.lastTick = now();
  S.paused = false;
  if (!S.steps.length) { toast('This workout has no exercises yet', { iconName: 'info' }); return; }
  if (settings().wakeLock) cue.keepAwake(true);
  if (mode === 'timed') {
    S.phase = 'ready';
    startPhase(now(), true);
  } else {
    S.phase = 'run';
    S.phaseStart = now();
    S.phaseEndsAt = null;
    announceWork(S.steps[0], true);
    glowStart(S.steps[0]);
  }
  persist();
  render();
  startLoop();
}

function finish(early = false) {
  const day = getDay(S.key);
  const work = S.steps.slice(0, early ? S.i : S.steps.length).filter((s) => s.kind === 'work');
  const reps = work.reduce((n, s) => n + (s.mode === 'reps' ? (s.reps || 0) * (s.perSide ? 2 : 1) : 0), 0);
  const sets = work.filter((s) => s.blockKind === 'main' || s.blockKind === 'finisher').length;
  S.phase = 'done';
  S.summary = { durationSec: Math.round(elapsedMs() / 1000), reps, sets, exercises: countExercises(day) };
  update((s) => {
    s.log[S.key] = { completed: true, at: now(), mode: S.mode, durationSec: S.summary.durationSec, sets, reps };
  });
  stopLoop();
  cue.keepAwake(false);
  if (soundOn()) cue.doneChime();
  if (voiceOn()) cue.say('Workout complete. Great work.');
  if (settings().haptics) cue.haptic([20, 60, 20]);
  saveSession(null);
  if (!el) show(); else render();
  renderAccessory();
}

function clearSession() {
  stopLoop();
  cue.stopSpeech();
  cue.keepAwake(false);
  S = null;
  saveSession(null);
  renderAccessory();
}

/** Before switching profile: pause and save the session under its own profile, then clear it from screen. */
export function suspendForSwitch() {
  if (S && S.phase !== 'select' && S.phase !== 'done') {
    if (!S.paused) freeze();
    persist();
  }
  stopLoop();
  cue.stopSpeech();
  cue.keepAwake(false);
  if (el) {
    el.remove();
    el = null;
    document.documentElement.style.overflow = '';
    document.body.classList.remove('cover-open');
    stage.unmount();
  }
  S = null;
  renderAccessory();
}

export function restoreSession() {
  const saved = loadSession();
  if (!saved || !saved.steps?.length || saved.phase === 'done' || saved.phase === 'select') return;
  if (!getDay(saved.key)) { saveSession(null); return; }
  S = { ...saved, paused: true, lastTick: now() };
  if (S.remainingMs == null) S.remainingMs = 0;
  renderAccessory();
}

function persist() {
  if (!S || S.phase === 'select' || S.phase === 'done') return;
  const remainingMs = S.paused ? S.remainingMs : Math.max(0, (S.phaseEndsAt || now()) - now());
  const pacedRemaining = S.pacedEndsAt ? Math.max(0, S.pacedEndsAt - now()) : S.pacedRemaining;
  saveSession({ ...S, remainingMs, pacedRemaining, pacedEndsAt: null });
}

/** Stop the clocks (workout time, the rest or phase countdown, an own-pace hold timer). */
function freeze() {
  S.paused = true;
  if (onPhaseClock()) S.remainingMs = Math.max(0, S.phaseEndsAt - now());
  if (S.pacedEndsAt) { S.pacedRemaining = Math.max(0, S.pacedEndsAt - now()); S.pacedEndsAt = null; }
}

function thaw() {
  S.paused = false;
  S.lastTick = now();
  if (onPhaseClock()) {
    S.phaseEndsAt = now() + (S.remainingMs || 0);
    S.phaseStart = S.phaseEndsAt - phaseLength(S.steps[S.i] || {}) * 1000;
  }
  if (S.pacedRemaining != null) { S.pacedEndsAt = now() + S.pacedRemaining; S.pacedRemaining = null; }
}

/* ---------- Timed engine ---------- */

function phaseLength(st) {
  if (S.phase === 'ready') return settings().getReady;
  return st.kind === 'rest' ? st.sec : st.workSec;
}

function startPhase(at, withCues) {
  const st = S.steps[S.i];
  S.phaseStart = at;
  S.phaseEndsAt = at + phaseLength(st) * 1000;
  S.lastSecond = null;
  S.lastRep = 0;
  S.halfCued = false;
  if (!withCues) return;
  if (settings().haptics) cue.haptic(15);
  if (S.phase === 'ready') {
    if (voiceOn()) cue.say(`Get ready. First up: ${spokenRx(S.steps[0])}`);
  } else if (st.kind === 'work') {
    if (soundOn()) cue.goBeep();
    announceWork(st);
    glowStart(st);
  } else if (voiceOn()) {
    const next = S.steps[st.next];
    const prevWork = S.steps.slice(0, S.i).reverse().find((x) => x.kind === 'work');
    const same = next && prevWork && next.exId === prevWork.exId;
    if (st.active) cue.say(`${st.label}. ${st.sec} seconds.`);
    else if (st.label === 'Transition') cue.say(next ? `Next: ${next.name}.` : 'Last one done.');
    else cue.say(`Rest ${st.sec} seconds.${next ? (same ? '' : ` Next: ${next.name}.`) : ''}`);
  }
}

function announceWork(st, first = false) {
  if (!voiceOn() || !st) return;
  const prev = S.steps.slice(0, S.i).reverse().find((x) => x.kind === 'work');
  if (!first && prev && prev.exId === st.exId) cue.say(`${st.circuit ? 'Round' : 'Set'} ${st.set}. ${amountText(st)}.`);
  else cue.say(spokenRx(st));
}

function amountText(st) {
  const side = `${st.perSide ? ' each side' : ''}${st.alternating ? ', alternating' : ''}`;
  return st.mode === 'time' ? `${st.duration} seconds${side}` : `${st.reps} reps${side}`;
}
const spokenRx = (st) => `${st.name}. ${amountText(st)}.`;

function advance(at, withCues = true) {
  if (S.phase === 'ready') {
    S.phase = 'run';
    S.i = 0;
  } else {
    S.i++;
    if (S.i >= S.steps.length) { finish(); return false; }
  }
  startPhase(at, withCues);
  return true;
}

/* ---------- Own-pace engine ---------- */

/** Enter step S.i: a rest starts counting down; a set waits for Done (or its hold timer). */
function pacedEnter(at, withCues) {
  const st = S.steps[S.i];
  S.pacedEndsAt = null;
  S.pacedRemaining = null;
  if (st.kind === 'rest') { startPhase(at, withCues); return; }
  S.phaseStart = at;
  S.phaseEndsAt = null;
  S.lastSecond = null;
  if (!withCues) return;
  if (soundOn()) cue.goBeep();
  if (settings().haptics) cue.haptic(15);
  announceWork(st);
  glowStart(st);
}

function pacedAdvance(at, withCues = true) {
  if (!workLeftAfter(S.i)) { finish(); return false; }
  S.i++;
  pacedEnter(at, withCues);
  return true;
}

function pacedTick(t) {
  // Rests and hold timers end by themselves (catching up if the page was in the background)
  let changed = false;
  for (;;) {
    const st = S.steps[S.i];
    const endsAt = st.kind === 'rest' ? S.phaseEndsAt : S.pacedEndsAt;
    if (!endsAt || t < endsAt) break;
    const behind = t - endsAt > 1500;
    if (st.kind === 'work' && !behind && settings().haptics) cue.haptic([15, 40, 15]);
    if (!pacedAdvance(endsAt, !behind)) return;
    changed = true;
  }
  if (changed) { persist(); render(); renderAccessory(); return; }
  const st = S.steps[S.i];
  const endsAt = st.kind === 'rest' ? S.phaseEndsAt : S.pacedEndsAt;
  if (endsAt) {
    const sec = Math.ceil((endsAt - t) / 1000);
    if (sec !== S.lastSecond) {
      S.lastSecond = sec;
      if (sec <= 3 && sec >= 1 && soundOn()) cue.countBeep();
    }
    if (st.kind === 'work' && st.perSide && !S.pacedHalf && endsAt - t <= S.pacedTotal / 2) {
      S.pacedHalf = true;
      sideGlow('right');
      if (voiceOn()) cue.say('Switch sides');
      if (settings().haptics) cue.haptic(15);
    }
  }
  live();
}

function tick() {
  if (!S || S.phase === 'select' || S.phase === 'done') return;
  const t = now();
  S.lastTick = t;
  if (S.paused) { live(); return; }
  if (S.mode !== 'timed') { pacedTick(t); return; }

  // Catch up if the page was in the background
  let changed = false;
  while (S && S.phase !== 'done' && t >= S.phaseEndsAt) {
    const behind = t - S.phaseEndsAt > 1500;
    if (!advance(S.phaseEndsAt, !behind)) return;
    changed = true;
  }
  if (!S) return;
  if (changed) { persist(); render(); renderAccessory(); return; }

  const st = S.steps[S.i];
  const remaining = (S.phaseEndsAt - t) / 1000;
  const sec = Math.ceil(remaining);
  if (sec !== S.lastSecond) {
    S.lastSecond = sec;
    if (sec <= 3 && sec >= 1 && soundOn()) cue.countBeep();
  }
  if (S.phase === 'run' && st.kind === 'work') {
    if (st.mode === 'reps') {
      const rep = currentRep(st, t);
      if (rep.total > S.lastRep) {
        S.lastRep = rep.total;
        if (soundOn() && settings().repTick && rep.total > 1) cue.tick();
        if (st.perSide && !st.alternating && rep.total === st.reps + 1) {
          sideGlow('right');
          if (voiceOn()) cue.say('Switch sides');
        }
      }
    } else if (st.perSide && !S.halfCued && t - S.phaseStart >= st.workSec * 500) {
      S.halfCued = true;
      sideGlow('right');
      if (voiceOn()) cue.say('Switch sides');
      if (settings().haptics) cue.haptic(15);
    }
  }
  live();
}

function currentRep(st, t = now()) {
  const sides = st.perSide ? 2 : 1;
  const total = Math.max(1, st.reps * sides);
  const elapsed = S.paused ? (S.phaseEndsAt - S.phaseStart) - S.remainingMs : t - S.phaseStart;
  const per = (st.workSec * 1000) / total;
  const n = Math.min(total, Math.floor(elapsed / per) + 1);
  // Alternating moves count left + right as one rep
  if (st.alternating) return { total: n, inSide: Math.ceil(n / sides), side: 'Alternate sides' };
  return { total: n, inSide: ((n - 1) % st.reps) + 1, side: st.perSide ? (n > st.reps ? 'Right side' : 'Left side') : '' };
}

function startLoop() {
  stopLoop();
  const frame = () => { tick(); drawStage(); loopId = requestAnimationFrame(frame); };
  loopId = requestAnimationFrame(frame);
  intervalId = setInterval(tick, 250);
}
function stopLoop() {
  cancelAnimationFrame(loopId);
  clearInterval(intervalId);
  loopId = intervalId = 0;
}

/* ---------- Controls ---------- */

function togglePause() {
  if (!S || S.phase === 'select' || S.phase === 'done') return;
  cue.unlock();
  if (S.paused) {
    thaw();
    if (settings().wakeLock) cue.keepAwake(true);
    if (!loopId) startLoop();
  } else {
    freeze();
    cue.stopSpeech();
  }
  persist();
  render();
  renderAccessory();
}

function next() {
  if (!S) return;
  cue.unlock();
  const wasPaused = S.paused;
  if (S.mode === 'timed') {
    if (!advance(now())) return;
  } else {
    if (!pacedAdvance(now())) return;
    if (settings().haptics) cue.haptic(12);
  }
  // Moving on resumes a paused workout
  if (wasPaused) { S.paused = false; S.lastTick = now(); }
  if (!loopId) startLoop();
  persist();
  render();
  renderAccessory();
}

function prev() {
  if (!S) return;
  if (S.mode === 'timed') {
    if (S.phase === 'ready') return;
    let j = S.i;
    const curWork = S.steps[j].kind === 'work';
    // Restart the current set if it has been running, otherwise go back one set
    const running = now() - S.phaseStart > 3000;
    if (!(curWork && running)) {
      j--;
      while (j > 0 && S.steps[j].kind !== 'work') j--;
      j = Math.max(0, j);
    }
    S.i = j;
    S.phase = 'run';
    startPhase(now(), true);
  } else {
    // Back to the previous set (from a rest, that is the set just finished)
    let j = S.i - 1;
    while (j > 0 && S.steps[j].kind !== 'work') j--;
    S.i = Math.max(0, j);
    pacedEnter(now(), false);
  }
  if (S.paused) { S.paused = false; S.lastTick = now(); }
  if (!loopId) startLoop();
  persist();
  render();
}

function addRest(sec) {
  if (!S || !onPhaseClock()) return;
  if (S.paused) S.remainingMs += sec * 1000; else S.phaseEndsAt += sec * 1000;
  S.phaseStart += 0;
  persist();
  live();
}

function startPacedTimer() {
  const st = S.steps[S.i];
  cue.unlock();
  if (S.paused) { S.paused = false; S.lastTick = now(); }
  S.pacedTotal = st.workSec * 1000;
  S.pacedEndsAt = now() + S.pacedTotal;
  S.pacedRemaining = null;
  S.pacedHalf = false;
  S.lastSecond = null;
  glowStart(st);
  if (soundOn()) cue.goBeep();
  if (!loopId) startLoop();
  persist();
  render();
  renderAccessory();
}

function toggleMute() {
  const muted = !settings().muted;
  update((s) => { s.settings.muted = muted; });
  if (muted) cue.stopSpeech();
  toast(muted ? 'Sounds and voice off' : 'Sounds and voice on', { iconName: muted ? 'volume-x' : 'volume-2', duration: 1600 });
  render();
}

function muteButton() {
  const m = !!settings().muted;
  return `<button class="icon-btn glass glass-interactive" data-action="pl-mute" aria-label="${m ? 'Unmute' : 'Mute'}" aria-pressed="${m}">${icon(m ? 'volume-x' : 'volume-2')}</button>`;
}

async function endWorkout() {
  if (!S) return;
  if (S.phase === 'select' || S.phase === 'done') { hide(true); return; }
  const wasPaused = S.paused;
  if (!wasPaused) togglePause();
  const v = await alertDialog({
    title: 'End workout?',
    message: 'Save it as complete, or discard this session. Discarding keeps the day unchecked.',
    actions: [{ label: 'Save as Complete', value: 'save', style: 'filled' }, { label: 'Discard', value: 'discard', style: 'danger' }, { label: 'Keep Going', value: 'keep', style: 'gray' }],
  });
  if (v === 'save') finish(true);
  else if (v === 'discard') { clearSession(); hide(true); }
  else if (!wasPaused) togglePause();
}

/* ---------- Cover ---------- */

function show() {
  if (!el) {
    el = document.createElement('div');
    el.className = 'cover plain player';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Workout');
    document.getElementById('overlays').appendChild(el);
    document.documentElement.style.overflow = 'hidden';
    document.body.classList.add('cover-open');
    bindStage(el);
    stage.preload((getDay(S.key)?.blocks || []).flatMap((b) => b.items.map((it) => it.exId)));
  }
  render();
  renderAccessory();
  if (hasActiveSession() && !loopId) startLoop();
}

function hide(clear = false) {
  if (!el) return;
  const node = el;
  el = null;
  setTimeout(() => { if (!el) stage.unmount(); }, 360);
  node.classList.add('out');
  document.documentElement.style.overflow = '';
  document.body.classList.remove('cover-open');
  setTimeout(() => node.remove(), 360);
  if (clear && S && (S.phase === 'select' || S.phase === 'done')) S = null;
  renderAccessory();
}

function render() {
  if (!el || !S) return;
  const phaseClass = S.phase === 'select' ? 'select' : S.phase === 'done' ? 'done' : S.phase === 'ready' ? 'ready' : S.steps[S.i]?.kind === 'rest' ? 'rest' : 'work';
  const running = phaseClass !== 'select' && phaseClass !== 'done';
  el.dataset.phase = phaseClass;
  el.classList.toggle('is-paused', !!S.paused);
  el.classList.toggle('running', running);
  if (!running) {
    stage.unmount();
    el.innerHTML = phaseClass === 'select' ? selectView() : doneView();
    return;
  }
  // The stage stays in place from step to step; only what lies over it is redrawn
  if (!el.querySelector('.ws')) {
    el.innerHTML = '<div class="ws"><div class="ws-stage"></div><div class="ws-ui"></div></div>';
    stage.mount(el.querySelector('.ws-stage'));
  }
  el.querySelector('.ws-ui').innerHTML = runView();
  if (S.glow) { sideGlow(S.glow); S.glow = null; }
  fit();
  live();
}

/* ---------- Side glow ---------- */

/** A set done one side at a time starts on the left: glow that edge once the screen shows the set. */
function glowStart(st) {
  if (el && st?.perSide && !st.alternating) S.glow = 'left';
}

/** Pulse a soft glow from one edge of the screen for a few seconds, to show which side to work. */
function sideGlow(side) {
  if (!el) return;
  el.querySelectorAll('.pl-glow').forEach((g) => g.remove());
  const g = document.createElement('div');
  g.className = `pl-glow ${side}`;
  g.setAttribute('aria-hidden', 'true');
  g.addEventListener('animationend', () => g.remove());
  (el.querySelector('.ws-stage') || el).after(g);
}

/** Fit the title on its line and tell the stage how much room is left for him. */
function fit() {
  const ui = el?.querySelector('.ws-ui'), room = ui?.querySelector('.ws-room'), name = ui?.querySelector('.ws-name');
  if (!room) return;
  name.classList.remove('two');
  let size = 40; name.style.fontSize = `${size}px`;
  while (size > 27 && name.scrollWidth > name.clientWidth) name.style.fontSize = `${--size}px`;
  if (name.scrollWidth > name.clientWidth) { name.classList.add('two'); name.style.fontSize = ''; }
  const all = ui.getBoundingClientRect(), r = room.getBoundingClientRect();
  stage.place({ top: (r.top - all.top + 6) / all.height, bottom: (r.bottom - all.top - 10) / all.height, left: (r.left - all.left) / all.width, right: (r.right - all.left) / all.width });
  const list = ui.querySelector('.tk-list'), cur = list?.querySelector('.cur, .next');
  if (cur) list.scrollLeft = cur.offsetLeft - list.clientWidth / 2 + cur.offsetWidth / 2;
}

window.addEventListener('resize', () => { if (el && hasActiveSession()) fit(); });

/* ---------- The man on the stage ---------- */

let beat = 0, beatAt = 0, beatStep = '';   // his own clock where nothing counts the reps: rests, holds, own pace

/** The set on screen: the one you do, or in a rest (and before the start) the one that comes next. */
function onStage() {
  if (S.phase === 'ready') return S.steps[0];
  const st = S.steps[S.i];
  return st.kind === 'rest' ? S.steps[st.next] || null : st;
}

function drawStage() {
  if (!el || !hasActiveSession()) return;
  const st = onStage(), t = now();
  if (!st) return;
  const step = `${S.phase}:${S.i}`;
  if (step !== beatStep) { beatStep = step; beat = 0; beatAt = t; }
  const perRep = (EX[st.exId]?.tempo || 3) * 1000;
  if (!S.paused) beat += Math.min(100, t - beatAt) / perRep;
  beatAt = t;
  const counting = S.mode === 'timed' && S.phase === 'run' && S.steps[S.i] === st && st.mode === 'reps';
  stage.show(st.exId, { mirror: onRightSide(st, t) });
  stage.draw(counting ? repsIn(st, t) : beat, perRep / 1000);
}

/** Is the set on screen in its second half, the right side? */
function onRightSide(st, t = now()) {
  if (!st.perSide || S.phase !== 'run' || S.steps[S.i] !== st) return false;
  if (st.alternating) return st.mode === 'reps' && S.mode === 'timed' ? Math.floor(repsIn(st, t)) % 2 === 1 : Math.floor(beat) % 2 === 1;
  if (S.mode === 'timed') return repsIn(st, t) * 2 >= (st.mode === 'reps' ? st.reps * 2 : 1);
  if (S.pacedEndsAt || S.pacedRemaining != null) return (S.pacedEndsAt ? S.pacedEndsAt - t : S.pacedRemaining) <= S.pacedTotal / 2;
  return false;
}

/** Timed sets: reps done so far, with fractions (for holds, the share of the time that has passed). */
function repsIn(st, t = now()) {
  const total = st.mode === 'reps' ? Math.max(1, st.reps * (st.perSide ? 2 : 1)) : 1;
  const passed = S.paused ? st.workSec * 1000 - S.remainingMs : t - S.phaseStart;
  return Math.min(total - 0.0001, Math.max(0, passed / (st.workSec * 1000) * total));
}

/** Drag sideways to turn him, swipe up for the instructions. */
function bindStage(root) {
  let from = null;
  root.addEventListener('pointerdown', (e) => {
    if (!root.classList.contains('running') || e.target.closest('button, .tk')) return;
    from = { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientX, way: '' };
  });
  root.addEventListener('pointermove', (e) => {
    if (!from || e.pointerId !== from.id) return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    if (!from.way && Math.hypot(dx, dy) > 8) { from.way = Math.abs(dx) > Math.abs(dy) ? 'turn' : 'lift'; root.setPointerCapture?.(e.pointerId); }
    if (from.way === 'turn') { stage.rotate((e.clientX - from.last) * -0.55); from.last = e.clientX; }
  });
  const end = (e) => {
    if (!from || e.pointerId !== from.id) return;
    const { way, y } = from; from = null;
    if (way === 'lift' && y - e.clientY > 40 && e.type === 'pointerup') openHowTo();
  };
  root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
}

/** Instructions for the exercise on screen, then the rest of the workout. */
function openHowTo() {
  const exId = onStage()?.exId;
  if (!exId || sheetOpen()) return;
  // Pause only if something is counting down; an untimed own-pace set keeps the workout clock running
  if (!S.paused && countdownRunning()) togglePause();
  const view = exerciseView(exId);
  openSheet({ ...view, render: () => view.render() + stillToCome() }, { detent: 'large' });
}

function stillToCome() {
  if (!hasActiveSession()) return '';
  const rows = [], seen = new Set([onStage()?.exId]);
  for (const st of S.steps.slice(S.i)) {
    if (st.kind !== 'work' || seen.has(st.exId)) continue;
    seen.add(st.exId);
    rows.push(`<li class="row"><span class="grow truncate">${esc(st.name)}</span><span class="sec num">${st.sets > 1 ? `${st.sets} × ` : ''}${esc(amountShort(st))}</span></li>`);
  }
  return rows.length ? `<section class="section"><div class="section-head"><div class="section-title">Still to Come</div></div><ul class="list steps">${rows.join('')}</ul></section>` : '';
}

function topBar() {
  const cur = S.steps[S.i];
  const exNo = (S.phase === 'ready' ? S.steps[0] : cur?.kind === 'work' ? cur : S.steps[cur?.next] || cur)?.exerciseNo || 0;
  const total = S.steps.find((x) => x.kind === 'work')?.exerciseTotal || 0;
  return `<header class="ws-top">
    <div class="ws-top-start"><button class="icon-btn glass glass-interactive" data-action="pl-min" aria-label="Minimise workout">${icon('chevron-down')}</button>
      <button class="icon-btn glass glass-interactive" data-action="pl-howto" aria-label="How to do this exercise">${icon('info')}</button></div>
    <div class="ws-clock"><b class="fig num" data-pl-elapsed aria-label="Workout time">${fmtDuration(elapsedMs() / 1000)}</b><span>${exNo ? `Exercise ${exNo} of ${total}` : esc(S.title)}</span></div>
    <div class="ws-top-end">${muteButton()}<button class="toolbar-pill glass glass-interactive" data-action="pl-end">End</button></div>
  </header>`;
}

function selectView() {
  const day = getDay(S.key);
  const est = Math.round((day.estSec || estimateSeconds(day, EX)) / 60);
  const main = day.blocks.filter((b) => b.items.length);
  return `<div class="pl-select">
    <header class="pl-top">
      <button class="icon-btn glass glass-interactive" data-action="pl-close" aria-label="Close">${icon('x')}</button>
      <span></span>${muteButton()}
    </header>
    <div class="pl-select-head">
      <div class="eyebrow accent">${esc(relativeLabel(S.key))}</div>
      <h1 class="pl-title balance">${esc(day.title)}</h1>
      <div class="hero-meta" style="justify-content:center"><span>${icon('clock')} ${est} min</span><span>${icon('list')} ${countExercises(day)} exercises</span></div>
    </div>
    <div class="mode-buttons">
      <button class="mode-btn primary" data-action="pl-mode" data-mode="timed">
        <span class="mode-icon">${icon('timer')}</span>
        <span class="mode-label">Timed</span>
        <span class="mode-sub">Countdown for every set and rest. Hands-free with voice cues.</span>
      </button>
      <button class="mode-btn" data-action="pl-mode" data-mode="paced">
        <span class="mode-icon">${icon('hand')}</span>
        <span class="mode-label">Own Pace</span>
        <span class="mode-sub">Tap Done after each set. Rests count down on their own.</span>
      </button>
    </div>
    <div class="pl-outline">
      ${main.map((b) => `<div class="pl-outline-block"><div class="eyebrow">${esc(b.name)}${b.format === 'circuit' && b.rounds > 1 ? ` · ${b.rounds} rounds` : ''}</div>
        ${b.items.map((it) => `<div class="pl-outline-item"><span class="truncate">${esc(EX[it.exId]?.name || it.exId)}</span><span class="sec num">${b.format === 'circuit' ? '' : `${it.sets} × `}${it.mode === 'time' ? `${it.duration}s` : it.reps}${perSideAmount(it, EX[it.exId]) ? '/side' : ''}</span></div>`).join('')}
      </div>`).join('')}
    </div>
  </div>`;
}


function runView() {
  const st = S.steps[S.i];
  const ready = S.phase === 'ready', rest = !ready && st.kind === 'rest', work = !ready && !rest;
  const show = onStage();
  const name = ready ? 'Get Ready' : rest ? (st.active ? st.label : 'Rest') : st.name;
  return `${topBar()}
    <div class="ws-head">
      <h1 class="ws-name">${esc(name)}</h1>
      ${trackHtml()}
    </div>
    <div class="ws-room"></div>
    <div class="ws-count">
      ${rest ? '<button class="ws-add glass glass-interactive" data-action="pl-add" data-sec="15">+15 s</button>' : ''}
      <div class="ws-num fig num" data-pl-big></div>
      <div class="ws-unit" data-pl-small></div>
    </div>
    ${controls(st, { ready, rest, work })}`;
}

/** What a skip button says: a small word, where it leads, and a detail. */
const skipText = (word, to, more = '') => `<small>${esc(word)}</small><b>${esc(to)}</b>${more ? `<span>${esc(more)}</span>` : ''}`;

/** A set as Back and Next name it: just its number while the exercise stays the same, else the exercise too. */
function nameSet(st, exId) {
  if (st.exId === exId && st.sets > 1) return [setLabel(st), amountShort(st)];
  return [st.name, st.sets > 1 ? `${setLabel(st)}${st.perSide ? '' : ` · ${amountShort(st)}`}` : amountShort(st)];   // short enough for one line
}

function backText() {
  let j = S.i - 1; while (j > 0 && S.steps[j].kind !== 'work') j--;   // from a rest, the set just finished
  const to = j >= 0 && S.phase !== 'ready' ? S.steps[j] : null;
  return to ? skipText('Back', ...nameSet(to, onStage()?.exId)) : skipText('Back', 'Start');
}

function nextText() {
  if (S.phase === 'ready') return skipText('Next', ...nameSet(S.steps[0]));
  if (!workLeftAfter(S.i)) return skipText('Next', 'Finish', 'Last set');
  const st = S.steps[S.i], after = S.steps[S.i + 1], pause = after.kind === 'rest', to = pause ? S.steps[after.next] : after;
  const now_ = st.kind === 'work' ? st : [...S.steps.slice(0, S.i)].reverse().find((x) => x.kind === 'work');
  const [name, detail] = nameSet(to, now_?.exId);
  return skipText('Next', name, pause ? `after ${restText(after.sec)} ${after.active ? after.label.toLowerCase() : 'rest'}` : detail);
}

/** The lime button (pause, or Done at your own pace), and under it where Back and Next lead. */
function controls(st, { ready, work }) {
  const paced = S.mode !== 'timed' && work;
  const timing = !!(S.pacedEndsAt || S.pacedRemaining != null);
  const pauseBtn = ['pl-pause', S.paused ? 'play' : 'pause', S.paused ? 'Resume' : 'Pause'];
  const main = paced && !timing ? (st.mode === 'time' ? ['pl-timer', 'timer', 'Start the timer'] : ['pl-next', workLeftAfter(S.i) ? 'check' : 'flag', workLeftAfter(S.i) ? 'Done' : 'Finish']) : pauseBtn;
  const c = 2 * Math.PI * 47, canGoBack = !ready && (S.steps.slice(0, S.i).some((x) => x.kind === 'work') || (S.mode === 'timed' && work));
  return `<footer class="ws-controls">
    <div class="ws-row">
      <button class="ws-main" data-action="${main[0]}" aria-label="${main[2]}">
        <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47"/><circle cx="50" cy="50" r="47" class="val" data-pl-ring data-c="${c.toFixed(2)}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${paced && !timing ? c.toFixed(2) : 0}"/></svg>
        <span>${icon(main[1], 'lg')}</span>
      </button>
      ${main === pauseBtn ? '' : `<button class="ws-pause" data-action="pl-pause" aria-label="${pauseBtn[2]} the workout">${icon(pauseBtn[1])}</button>`}
    </div>
    <button class="ws-skip" data-action="pl-prev" data-pl-back ${canGoBack ? '' : 'disabled'}>${backText()}</button>
    <button class="ws-skip" data-action="pl-next">${nextText()}</button>
  </footer>`;
}

/* ---------- Set track ---------- */

const restText = (sec) => (sec >= 60 ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : `${sec}s`);

/** done / cur (on screen) / next (the set coming after a rest, or the first one) / todo */
function railState(i) {
  if (S.phase === 'ready') return i === 0 ? 'next' : 'todo';
  if (i < S.i) return 'done';
  if (i === S.i) return 'cur';
  return S.steps[S.i].kind === 'rest' && S.steps[S.i].next === i ? 'next' : 'todo';
}

/**
 * Under the title, only when there is something to count: the sets of this exercise, or the rounds
 * of a circuit or pair. The set you are on fills up as it goes; a finished one gets a tick. The
 * line between two is the rest, with its time. Rounds of several moves show the current round open
 * (its moves A, B, C…) and the others folded into one pill each.
 * − and + remove or add a set (or round) for this workout.
 */
function trackHtml() {
  const none = '<div class="tk"></div>';   // keeps its space, so nothing under it moves
  const ready = S.phase === 'ready';
  const anchor = ready ? S.steps[0] : S.steps[S.i];
  if (!anchor?.g) return none;
  const group = [];
  S.steps.forEach((st, i) => { if (st.g === anchor.g) group.push({ st, i }); });
  const work = group.filter((x) => x.st.kind === 'work');
  const first = work[0]?.st;
  if (!first || first.sets < 2) return none;
  const circuit = first.round != null, rounds = circuit && first.items > 1;
  const word = first.circuit ? 'Round' : 'Set';
  const pill = (x, text, aria) => {
    const s = railState(x.i);
    return `<span class="tk-pill ${s}" role="listitem" aria-label="${esc(aria)}${s === 'done' ? ', done' : s === 'cur' ? ', now' : ''}">${s === 'cur' ? '<i data-pl-fill></i>' : ''}${s === 'done' ? icon('check') : `<b>${esc(text)}</b>`}</span>`;
  };
  const link = (a, b) => {
    const rest = group.find((x) => x.i > a.i && x.i < b.i && x.st.kind === 'rest');
    const s = rest ? railState(rest.i) : ['done', 'cur'].includes(railState(b.i)) ? 'done' : 'todo';
    return `<span class="tk-link ${s}" role="presentation">${rest ? restText(rest.st.sec) : ''}</span>`;
  };
  let html;
  if (!rounds) html = work.map((x, k) => `${k ? link(work[k - 1], x) : ''}${pill(x, String(x.st.set), `${circuit ? word : 'Set'} ${x.st.set}`)}`).join('');
  else {
    const byRound = [];
    for (const x of work) (byRound[x.st.round - 1] ||= []).push(x);
    // During the rest after a round, the next round is the open one
    const showing = anchor.kind === 'rest' && S.steps[anchor.next]?.g === anchor.g ? S.steps[anchor.next] : anchor;
    const curRound = ready ? 1 : showing.round;
    html = byRound.map((xs, k) => {
      const r = k + 1, gap = k ? link(byRound[k - 1][byRound[k - 1].length - 1], xs[0]) : '';
      if (r === curRound) return `${gap}<span class="tk-round" role="listitem" aria-label="${word} ${r} of ${byRound.length}"><small>${word}<b>${r}</b></small>${xs.map((x) => pill(x, String.fromCharCode(65 + x.st.ii), x.st.name)).join('')}</span>`;
      const done = !ready && xs.every((x) => x.i < S.i);
      return `${gap}<span class="tk-pill fold ${done ? 'done' : 'todo'}" role="listitem" aria-label="${word} ${r}${done ? ', done' : ''}">${done ? icon('check') : `<b>${r}</b>`}</span>`;
    }).join('');
  }
  const unit = (circuit ? word : 'set').toLowerCase();
  const canRemove = first.sets > Math.max(1, ready ? 1 : anchor.set);
  return `<div class="tk">
    <button class="tk-btn" data-action="pl-sets" data-delta="-1" aria-label="Remove a ${unit}" ${canRemove ? '' : 'disabled'}>${icon('minus')}</button>
    <div class="tk-list" role="list" aria-label="${rounds ? `${word}s` : 'Sets'}"><div class="tk-row">${html}</div></div>
    <button class="tk-btn" data-action="pl-sets" data-delta="1" aria-label="Add a ${unit}" ${first.sets >= 20 ? 'disabled' : ''}>${icon('plus')}</button>
  </div>`;
}

/** − / + on the track: change this exercise's sets (or this circuit's rounds) in the day's plan, then rebuild the steps. */
function changeSets(delta) {
  const cur = S.phase === 'ready' ? S.steps[0] : S.steps[S.i];
  const b = getDay(S.key)?.blocks[cur?.bi];
  if (!cur?.g || !b) return;
  const circuit = b.format === 'circuit';
  const total = circuit ? b.rounds : b.items[cur.ii].sets;
  const next = total + delta;
  if (next < Math.max(1, S.phase === 'ready' ? 1 : cur.set) || next > 20) return;
  const keyOf = (st) => `${st.kind}:${st.bi}:${st.ii}:${st.set}`;
  const key = keyOf(cur);
  const doneWork = S.steps.slice(0, S.i).filter((x) => x.kind === 'work').length;
  update((s) => {
    const d = s.plan.days[S.key];
    if (circuit) d.blocks[cur.bi].rounds = next; else d.blocks[cur.bi].items[cur.ii].sets = next;
    d.estSec = estimateSeconds(d, EX);
  });
  S.steps = flatten(getDay(S.key), EX);
  if (S.phase !== 'ready') {
    const i = S.steps.findIndex((st) => keyOf(st) === key);
    if (i >= 0) S.i = i;
    else {
      // The rest on screen disappeared (its set was the last): move to the next unfinished set
      const j = S.steps.reduce((acc, st, k) => (acc < 0 && st.kind === 'work' && S.steps.slice(0, k).filter((x) => x.kind === 'work').length === doneWork ? k : acc), -1);
      if (j < 0) { finish(); return; }
      S.i = j;
      if (S.mode === 'timed') startPhase(now(), true); else pacedEnter(now(), true);
    }
  }
  if (settings().haptics) cue.haptic(10);
  persist();
  render();
  renderAccessory();
}

const setLabel = (st) => (st.sets > 1 ? `${st.circuit ? 'Round' : 'Set'} ${st.set} of ${st.sets}` : st.block);
const amountShort = (st) => `${st.mode === 'time' ? `${st.duration} s` : `${st.reps} reps`}${st.perSide ? ' / side' : ''}`;

function doneView() {
  const sm = S.summary || {};
  return `<div class="pl-done">
    <header class="pl-top"><span style="width:44px"></span><span></span><span style="width:44px"></span></header>
    <div class="pl-done-badge">
      <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="pl-done-ring"/></svg>
      <span>${icon('check', 'xl bold')}</span>
    </div>
    <div class="eyebrow done-ink">Workout Complete</div>
    <h1 class="pl-title balance">${esc(S.title)}</h1>
    <div class="pl-stats">
      <div><b class="fig num">${fmtDuration(sm.durationSec || 0)}</b><span>Time</span></div>
      <div><b class="fig num">${sm.exercises || 0}</b><span>Exercises</span></div>
      <div><b class="fig num">${sm.sets || 0}</b><span>Sets</span></div>
      <div><b class="fig num">${sm.reps || 0}</b><span>Reps</span></div>
    </div>
    <p class="t-callout sec" style="text-align:center;margin:0">${esc(relativeLabel(S.key))} is checked off on your calendar.</p>
    <button class="btn btn-filled lg block" data-action="pl-done" style="max-width:420px">Done</button>
  </div>`;
}

/** Show a number; digits that change roll up into place. */
function roll(node, text) {
  const old = node.dataset.v;
  if (old === text) return;
  node.dataset.v = text;
  node.classList.toggle('long', text.length > 3);
  if (!old || old.length !== text.length || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    node.innerHTML = [...text].map((c) => `<span><i>${c}</i></span>`).join('');
    return;
  }
  [...text].forEach((c, k) => { if (c !== old[k]) node.children[k].innerHTML = `<i class="in">${c}</i><i class="out" aria-hidden="true">${old[k]}</i>`; });
}

/** Per-frame updates without re-rendering. */
function live() {
  if (!S) return;
  const t = now();
  const elapsedEl = document.querySelector('[data-pl-elapsed]');
  if (elapsedEl) elapsedEl.textContent = fmtDuration(elapsedMs() / 1000);
  const accT = document.querySelector('[data-acc-time]');
  if (accT) accT.textContent = accessoryTime();
  if (!el || !hasActiveSession()) return;
  const big = el.querySelector('[data-pl-big]');
  if (!big) return;
  const small = el.querySelector('[data-pl-small]'), st = S.steps[S.i];
  const work = S.phase === 'run' && st.kind === 'work', timed = S.mode === 'timed';
  const side = !work || !st.perSide ? '' : st.alternating ? 'Alternate sides' : onRightSide(st, t) ? 'Right side' : 'Left side';
  const say = (text, sd = side) => { const html = `${S.paused ? '<b>Paused</b> · ' : ''}${esc(text)}${sd ? ` · <b>${sd}</b>` : ''}`; if (small.dataset.v !== html) { small.dataset.v = html; small.innerHTML = html; } };
  let left = 1;   // share of the time still to go, for the ring and the pill

  if (!timed && work && !(S.pacedEndsAt || S.pacedRemaining != null)) {
    roll(big, String(st.mode === 'time' ? st.duration : st.reps));
    say(st.mode === 'time' ? 'seconds' : st.ramp ? 'light reps, about half effort' : 'reps', st.perSide ? (st.alternating ? 'Each side, alternating' : 'Each side, left first') : '');
    return;
  }
  const len = !timed && work ? S.pacedTotal : phaseLength(st) * 1000;
  const rem = !timed && work ? (S.pacedEndsAt ? Math.max(0, S.pacedEndsAt - t) : S.pacedRemaining) : S.paused ? S.remainingMs : Math.max(0, S.phaseEndsAt - t);
  const secs = Math.ceil(rem / 1000), counting = timed && work && st.mode === 'reps';
  left = len ? Math.min(1, rem / len) : 0;
  if (counting) {
    roll(big, String(currentRep(st, t).inSide));
    say(`of ${st.reps} ${st.ramp ? 'light ' : ''}reps · ${fmtDuration(secs)}`);
  } else {
    roll(big, secs >= 60 ? fmtDuration(secs) : String(secs));
    say(S.phase === 'ready' ? 'until you start' : st.kind === 'rest' ? 'until the next set' : 'seconds left');
  }
  big.classList.toggle('last', secs <= 3 && !counting);
  const ring = el.querySelector('[data-pl-ring]'), fill = el.querySelector('[data-pl-fill]');
  if (ring) ring.setAttribute('stroke-dashoffset', (parseFloat(ring.dataset.c) * (1 - left)).toFixed(1));
  if (fill) fill.style.width = `${((1 - left) * 100).toFixed(1)}%`;
  // Three seconds into a timed set, Back starts this set again
  const back = el.querySelector('[data-pl-back]');
  if (back && timed && work && t - S.phaseStart > 3000 && !back.dataset.again) { back.dataset.again = '1'; back.disabled = false; back.innerHTML = skipText('Restart', st.sets > 1 ? setLabel(st) : st.name); }
}

/* ---------- Accessory (mini player above the tab bar) ---------- */

function accessoryTime() {
  if (!S || S.phase === 'select' || S.phase === 'done') return '';
  if (S.mode !== 'timed' && !resting()) return fmtDuration(elapsedMs() / 1000);
  const rem = S.paused ? S.remainingMs : Math.max(0, S.phaseEndsAt - now());
  return fmtDuration(rem / 1000);
}

export function accessoryHtml() {
  if (!S || el || S.phase === 'select' || S.phase === 'done') return '';
  const st = S.steps[S.i];
  const title = S.phase === 'ready' ? 'Get Ready' : st?.kind === 'rest' ? 'Rest' : st?.name || S.title;
  const sub = S.paused ? 'Paused' : st?.kind === 'rest' ? 'Resting' : S.mode === 'timed' ? 'Working' : 'Own pace';
  return `<div class="accessory"><div class="accessory-inner glass">
    <button class="acc-open" data-action="pl-open" aria-label="Open workout">
      <span class="acc-icon ${st?.kind === 'rest' ? 'rest' : ''}">${icon(st?.kind === 'rest' ? 'hourglass' : 'dumbbell')}</span>
      <span class="grow" style="min-width:0;text-align:left"><span class="title" style="display:block">${esc(title)}</span><span class="sub">${esc(sub)} · <span class="num" data-acc-time>${accessoryTime()}</span></span></span>
    </button>
    <button class="icon-btn" data-action="pl-pause" aria-label="${S.paused ? 'Resume' : 'Pause'}">${icon(S.paused ? 'play' : 'pause')}</button>
    <button class="icon-btn" data-action="pl-next" aria-label="Next">${icon('skip-forward')}</button>
  </div></div>`;
}

export function renderAccessory() {
  document.dispatchEvent(new CustomEvent('reps:accessory'));
}

export const hasAccessory = () => !!accessoryHtml();
export const hasActiveSession = () => !!S && S.phase !== 'select' && S.phase !== 'done';

/* ---------- Actions ---------- */

export const actions = {
  'start-workout': (b) => { closeSheet(true); startWorkout(b.dataset.key); },
  'pl-mode': (b) => begin(b.dataset.mode),
  'pl-close': () => { hide(true); },
  'pl-min': () => hide(false),
  'pl-open': () => show(),
  'pl-end': () => endWorkout(),
  'pl-pause': () => togglePause(),
  'pl-next': () => next(),
  'pl-prev': () => prev(),
  'pl-add': (b) => addRest(+b.dataset.sec),
  'pl-timer': () => startPacedTimer(),
  'pl-mute': () => toggleMute(),
  'pl-sets': (b) => changeSets(+b.dataset.delta),
  'pl-done': () => { hide(true); S = null; renderAccessory(); },
  'pl-howto': () => openHowTo(),
};

export function onKey(e) {
  if (!el || !S || S.phase === 'select' || S.phase === 'done') return false;
  if (e.target.closest('input, textarea')) return false;
  if (e.key === ' ') { e.preventDefault(); togglePause(); return true; }
  if (e.key === 'ArrowRight') { next(); return true; }
  if (e.key === 'ArrowLeft') { prev(); return true; }
  return false;
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && S && !S.paused && S.phase !== 'done' && settings().wakeLock) cue.keepAwake(true);
  if (document.visibilityState === 'hidden') persist();
});

export { todayKey, fmtMinutes };
