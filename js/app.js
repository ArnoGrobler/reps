// App shell: tab routing, navigation bar, floating Liquid Glass tab bar,
// global event delegation, theme, profiles, sync and the workout accessory.

import { icon } from './icons.js';
import { getState, update, isDone, subscribe, loadSession, activeProfile, getRegistry, onBeforeSwitch, onAfterSwitch } from './store.js';
import { refreshSheet, openSheet, closeSheet, toast } from './ui.js';
import { renderToday } from './views/today.js';
import { renderCalendar, actions as calendarActions } from './views/calendar.js';
import { renderPlan, actions as planActions, resetPlanUi } from './views/plan.js';
import { renderLibrary, actions as libraryActions, onInput as libraryInput } from './views/library.js';
import { actions as dayActions } from './views/day.js';
import * as editor from './views/editor.js';
import * as settings from './views/settings.js';
import * as wizard from './wizard.js';
import * as player from './player.js';
import { haptic } from './audio.js';
import * as profiles from './views/profiles.js';
import * as syncViews from './views/sync.js';
import * as proven from './views/proven.js';
import * as activity from './views/activity.js';
import { startAutoSync, syncProfile } from './sync.js';
import { useFixedRoutine, ROUTINE_VERSION } from './generator.js';
import { allowedExercises } from './data.js';
import { todayKey } from './dates.js';

const TABS = [
  { id: 'today', label: 'Today', icon: 'house', render: renderToday },
  { id: 'calendar', label: 'Calendar', icon: 'calendar', render: renderCalendar },
  { id: 'plan', label: 'Plan', icon: 'clipboard-list', render: renderPlan },
];
const SEARCH = { id: 'library', label: 'Search', icon: 'search', render: renderLibrary };
const ALL = [...TABS, SEARCH];

const scrollPos = {};
let suppressClickUntil = 0; // a drag gesture just ended; ignore the click it produces
let tab = ALL.some((t) => t.id === location.hash.slice(1)) ? location.hash.slice(1) : 'today';

const ACTIONS = {
  ...calendarActions, ...planActions, ...libraryActions, ...dayActions,
  ...editor.actions, ...settings.actions, ...wizard.actions, ...player.actions, ...profiles.actions, ...syncViews.actions, ...proven.actions, ...activity.actions,
  'go-tab': (el) => go(el.dataset.tab),
  'open-settings': () => openSheet(settings.settingsView(), { detent: 'large' }),
};
const STEP = [editor.onStep, settings.onStep, wizard.onStep, activity.onStep];
const SEG = [editor.onSeg, settings.onSeg, wizard.onSeg, activity.onSeg];
const TOGGLE = [editor.onToggle, settings.onToggle, wizard.onToggle, profiles.onToggle, syncViews.onToggle];
const INPUT = [libraryInput, editor.onInput, wizard.onInput, profiles.onInput, syncViews.onInput, activity.onInput];
const CHANGE = [settings.onChange, wizard.onChange, profiles.onChange];

/* ---------- Shell ---------- */

function shell() {
  document.getElementById('app').innerHTML = `
    <header class="navbar" id="navbar">
      <div class="navbar-inner">
        <div class="nav-leading" id="nav-leading"></div>
        <div class="nav-title" id="nav-title"></div>
        <div class="nav-trailing" id="nav-trailing"></div>
      </div>
    </header>
    <main class="page" id="page" tabindex="-1"></main>
    <div id="accessory-slot"></div>
    <nav class="tabbar-wrap" id="tabbar-wrap" aria-label="Sections">
      <div class="tabbar glass" role="tablist" id="tabbar" style="--tabs:${TABS.length}">
        <span class="tab-lens" aria-hidden="true"></span>
        ${TABS.map((t, i) => `<button class="tab" role="tab" id="tab-${t.id}" data-action="go-tab" data-tab="${t.id}" data-i="${i}" aria-label="${t.label}">${icon(t.icon)}<span>${t.label}</span></button>`).join('')}
      </div>
      <button class="tab-search glass glass-interactive" role="tab" id="tab-library" data-action="go-tab" data-tab="library" aria-label="Search exercises">${icon('search')}</button>
    </nav>`;
}

function renderPage(animate = false) {
  const s = getState();
  const def = ALL.find((t) => t.id === tab);
  const view = def.render(s);
  const page = document.getElementById('page');
  page.innerHTML = view.body;
  if (animate) { page.classList.remove('enter'); void page.offsetWidth; page.classList.add('enter'); }
  page.classList.toggle('has-accessory', player.hasAccessory());
  document.body.dataset.tab = tab;
  document.getElementById('nav-title').textContent = view.title;
  const trailing = view.trailing ?? '';
  const me = activeProfile();
  const avatar = me ? `<button class="avatar-btn" data-action="open-settings" aria-label="${me.name}: account and settings">${profiles.avatarHtml(me, 'nav')}</button>` : '';
  document.getElementById('nav-trailing').innerHTML = `${trailing}${avatar}`;
  document.title = tab === 'today' ? 'Reps' : `${view.title} · Reps`;

  const tabbar = document.getElementById('tabbar');
  const idx = TABS.findIndex((t) => t.id === tab);
  tabbar.style.setProperty('--tab-i', Math.max(0, idx));
  tabbar.classList.toggle('no-lens', idx < 0);
  TABS.forEach((t) => {
    const b = document.getElementById(`tab-${t.id}`);
    b.classList.toggle('is-active', t.id === tab);
    b.setAttribute('aria-selected', t.id === tab);
  });
  const sb = document.getElementById('tab-library');
  sb.classList.toggle('is-active', tab === 'library');
  sb.setAttribute('aria-selected', tab === 'library');
  view.mount?.();
  onScroll();
}

function renderAccessory() {
  document.getElementById('accessory-slot').innerHTML = player.accessoryHtml();
  document.getElementById('page')?.classList.toggle('has-accessory', player.hasAccessory());
}

function go(id) {
  if (id === tab) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (id === 'plan') { resetPlanUi(); renderPage(); }
    return;
  }
  scrollPos[tab] = window.scrollY;
  tab = id;
  try { history.replaceState(null, '', `#${id}`); } catch { /* sandboxed */ }
  renderPage(true);
  window.scrollTo(0, scrollPos[id] || 0);
  if (id === 'calendar' && !scrollPos[id]) renderCalendar(getState()).mount?.();
}

function applyTheme(s) {
  const root = document.documentElement;
  if (s.settings.theme === 'system') delete root.dataset.theme;
  else root.dataset.theme = s.settings.theme;
  if (s.settings.accent === 'volt') delete root.dataset.accent;
  else root.dataset.accent = s.settings.accent;
  const dark = s.settings.theme === 'dark' || (s.settings.theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#22262D' : '#ECEEF1');
}

/* ---------- Scroll: edge effect + inline title ---------- */

function onScroll() {
  const nav = document.getElementById('navbar');
  nav?.classList.toggle('is-scrolled', window.scrollY > 36);
}

/* ---------- Gestures ---------- */

/** Press and slide along the tab bar: the selection lifts into a glass bubble that follows the thumb. */
function bindTabbarDrag() {
  const bar = document.getElementById('tabbar');
  const lens = bar.querySelector('.tab-lens');
  let down = false, moved = false, startX = 0, hover = -1, rect = null;
  // Jelly physics: the bubble stretches with drag speed, squashes vertically, and wobbles as it settles.
  const PRESSED = { x: 1.16, y: 1.36 };
  let sx = 1, sy = 1, vx = 0, vy = 0, tx = 1, ty = 1, raf = 0, lastX = 0, lastT = 0, speed = 0;
  const step = () => {
    vx = (vx + (tx - sx) * 0.28) * 0.7; sx += vx;
    vy = (vy + (ty - sy) * 0.28) * 0.7; sy += vy;
    lens.style.scale = `${sx.toFixed(3)} ${sy.toFixed(3)}`;
    if (down) { speed *= 0.9; tx = PRESSED.x + Math.min(0.5, speed * 0.4); ty = PRESSED.y - Math.min(0.3, speed * 0.24); }
    const moving = Math.abs(vx) + Math.abs(vy) + Math.abs(tx - sx) + Math.abs(ty - sy) > 0.002;
    if (down || moving) raf = requestAnimationFrame(step);
    else { raf = 0; lens.style.scale = ''; }
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(step); };
  const tabW = () => (rect.width - 8) / TABS.length;
  const place = (x) => {
    const w = tabW();
    bar.style.setProperty('--drag-x', `${Math.max(0, Math.min(rect.width - 8 - w, x - rect.left - 4 - w / 2))}px`);
    const i = Math.max(0, Math.min(TABS.length - 1, Math.floor((x - rect.left - 4) / w)));
    if (i === hover) return;
    hover = i;
    bar.querySelectorAll('.tab').forEach((t, k) => t.classList.toggle('is-hover', k === i));
    if (moved) { vy += 0.06; vx -= 0.03; kick(); }   // small bounce on each new tab
    if (moved && getState().settings.haptics) haptic(6);
  };
  bar.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    rect = bar.getBoundingClientRect();
    down = true; moved = false; startX = e.clientX; hover = -1;
    try { bar.setPointerCapture(e.pointerId); } catch { /* synthetic or lost pointer */ }
    place(e.clientX);
    bar.classList.add('is-pressing');
    lastX = e.clientX; lastT = performance.now(); speed = 0;
    sx = 1; sy = 1; vx = 0; vy = 0; tx = PRESSED.x; ty = PRESSED.y;   // pops up on touch
    kick();
  });
  bar.addEventListener('pointermove', (e) => {
    if (!down) return;
    if (Math.abs(e.clientX - startX) > 6) moved = true;
    const now = performance.now();
    const v = Math.abs(e.clientX - lastX) / Math.max(8, now - lastT);   // px per ms
    speed = speed * 0.5 + v * 0.5;
    lastX = e.clientX; lastT = now;
    place(e.clientX);
    kick();
  });
  const end = (cancel) => {
    if (!down) return;
    down = false;
    bar.classList.remove('is-pressing');
    bar.querySelectorAll('.tab').forEach((t) => t.classList.remove('is-hover'));
    if (cancel) { tx = 1; ty = 1; kick(); return; }
    suppressClickUntil = Date.now() + 400;
    tx = 1; ty = 1; vx -= 0.08; vy += 0.05;   // shrink back with a wobble while it slides home
    kick();
    if (TABS[hover]) go(TABS[hover].id);
  };
  bar.addEventListener('pointerup', () => end(false));
  bar.addEventListener('pointercancel', () => end(true));
}

/** Drag the workout mini-player upward to open the full workout screen. */
function bindAccessoryDrag() {
  const slot = document.getElementById('accessory-slot');
  let down = false, moved = false, startY = 0, dy = 0, t0 = 0, node = null;
  slot.addEventListener('pointerdown', (e) => {
    const inner = e.target.closest('.accessory-inner');
    if (!inner || e.target.closest('.icon-btn')) return;
    node = inner; down = true; moved = false; startY = e.clientY; dy = 0; t0 = performance.now();
    try { inner.setPointerCapture(e.pointerId); } catch { /* synthetic or lost pointer */ }
    inner.classList.add('is-dragging');
  });
  slot.addEventListener('pointermove', (e) => {
    if (!down) return;
    dy = e.clientY - startY;
    if (Math.abs(dy) > 6) moved = true;
    const y = dy < 0 ? dy : dy / 4;
    node.style.transform = `translateY(${y}px) scale(${1 + Math.min(0.06, Math.max(0, -dy) / 900)})`;
  });
  const end = (cancel) => {
    if (!down) return;
    down = false;
    node.classList.remove('is-dragging');
    node.style.transform = '';
    if (cancel || !moved) return;
    suppressClickUntil = Date.now() + 400;
    const velocity = dy / Math.max(1, performance.now() - t0);
    if (dy < -60 || velocity < -0.45) ACTIONS['pl-open']();
  };
  slot.addEventListener('pointerup', () => end(false));
  slot.addEventListener('pointercancel', () => end(true));
}

/* ---------- Events ---------- */

function bind() {
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    if (Date.now() < suppressClickUntil && el.closest('#tabbar, #accessory-slot')) return;
    const name = el.dataset.action;
    const s = getState();
    if (name === 'step') { STEP.some((fn) => fn(el.dataset.id, +el.dataset.dir)); return; }
    if (name === 'seg') {
      const seg = el.closest('.segmented');
      const btns = [...seg.querySelectorAll('button')];
      seg.style.setProperty('--i', btns.indexOf(el));
      btns.forEach((b) => { b.classList.toggle('is-on', b === el); b.setAttribute('aria-checked', b === el); });
      SEG.some((fn) => fn(el.dataset.id, el.dataset.value));
      return;
    }
    if (name === 'toggle') {
      el.setAttribute('aria-checked', el.getAttribute('aria-checked') !== 'true');
      TOGGLE.some((fn) => fn(el.dataset.id));
      return;
    }
    const fn = ACTIONS[name];
    if (fn) fn(el, e, s);
  });
  document.addEventListener('input', (e) => { INPUT.some((fn) => fn(e, getState())); });
  document.addEventListener('change', (e) => { CHANGE.some((fn) => fn(e, getState())); });
  document.addEventListener('keydown', (e) => player.onKey(e));
  window.addEventListener('scroll', onScroll, { passive: true });
  bindTabbarDrag();
  bindAccessoryDrag();
  document.addEventListener('reps:render', () => renderPage());
  document.addEventListener('reps:accessory', renderAccessory);
  document.addEventListener('reps:plan-created', () => { resetPlanUi(); go('today'); window.scrollTo(0, 0); });
  document.addEventListener('reps:sync', () => { syncViews.refreshStatusLines(); profiles.refreshProfiles(); });
  document.addEventListener('reps:profiles', () => { renderPage(); profiles.refreshProfiles(); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => applyTheme(getState()));
  window.addEventListener('hashchange', () => {
    const id = location.hash.slice(1);
    if (ALL.some((t) => t.id === id) && id !== tab) go(id);
  });
}

subscribe((s) => {
  keepRoutine();
  applyTheme(s);
  renderPage(false);
  refreshSheet();
  profiles.refreshProfiles();
});

/** Plans from before the fixed warm-up and cool-down (made here, synced in or restored) get them on upcoming days. */
function keepRoutine() {
  const plan = getState().plan;
  if (!plan || plan.routineVersion === ROUTINE_VERSION) return;
  const running = loadSession()?.key;   // a workout in progress stays as it is
  update((st) => useFixedRoutine(st.plan, allowedExercises(st.settings), { fromKey: todayKey(), skip: (k) => k === running || isDone(k, st) }), { silent: true, sameAge: true });
}

// Switching profile: park the running workout under the old profile, then load the new one.
onBeforeSwitch(() => { player.suspendForSwitch(); closeSheet(true); });
onAfterSwitch(() => {
  resetPlanUi();
  player.restoreSession();
  keepRoutine();
  renderAccessory();
  window.scrollTo(0, 0);
  syncProfile();
});

shell();
bind();
applyTheme(getState());
player.restoreSession();
keepRoutine();
renderPage();
renderAccessory();

const reg = getRegistry();
if (!activeProfile()) profiles.openProfiles({ firstRun: true });
else if (reg.askOnLaunch && reg.profiles.length > 1) profiles.openProfiles();
startAutoSync();

if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude\.ai|claudeusercontent/.test(location.hostname)) {
  // Check for a new version whenever the app comes back to the foreground, and reload
  // once it takes over so the new files are used (unless a workout is running).
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    if (player.hasActiveSession()) toast('A new version is ready', { iconName: 'refresh-cw', duration: 15000, action: { label: 'Reload', onClick: () => location.reload() } });
    else location.reload();
  });
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
}
