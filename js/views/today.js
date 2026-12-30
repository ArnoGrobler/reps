// Today tab: greeting, three figures, the week's minutes, the workout card, coming up.

import { icon } from '../icons.js';
import { esc } from '../ui.js';
import { EX } from '../data.js';
import { todayKey, addDays, fmt, fmtLong, relativeLabel, weekdayLetters, diffDays, fmtMinutes } from '../dates.js';
import { getDay, isDone, upNext, weekSummary, streaks, planProgress, dayStatus, totals, activeProfile } from '../store.js';
import { countExercises, estimateSeconds } from '../generator.js';
import { workoutPhoto } from '../photos.js';
import { activityMeta, activityIcon } from './activity.js';
import { avatarHtml } from './profiles.js';

export function renderToday(s) {
  const today = todayKey();
  if (!s.plan) {
    return {
      title: 'Today',
      body: `${greeting()}
      ${stats(s, today)}
      <div class="card hero onboard">
        <div class="onboard-icon">${icon('dumbbell')}</div>
        <div class="hero-title">Build your training plan</div>
        <p class="t-callout sec" style="margin:0">Pick your equipment, how many weeks, and how long you can train each day. Reps writes a week-by-week plan with sets, reps, rest and a demo video for every exercise.</p>
        <button class="btn btn-filled lg block" data-action="open-wizard">Create My Plan</button>
      </div>`,
    };
  }
  return {
    title: 'Today',
    body: `${greeting()}
      <div class="today-top">${stats(s, today)}${weekChart(s, today)}</div>
      ${upNextCards(s, today)}
      ${comingUp(s, today)}`,
  };
}

/** Picture and name; the picture opens the account sheet. */
function greeting() {
  const me = activeProfile();
  if (!me) return `<div class="page-head"><h1 class="t-large" style="margin:0">Today</h1></div>`;
  return `<button class="greet" data-action="open-settings" aria-label="${esc(me.name)}: account and settings">
    ${avatarHtml(me, 'hi')}<span><small>Welcome back,</small><b>${esc(me.name)}</b></span>
  </button>`;
}

/** When a plan begins, short enough for its tile: Tomorrow, Mon, 14 Jan. */
function startsOn(key, today) {
  const d = diffDays(today, key);
  return d <= 1 ? relativeLabel(key, today) : fmt(key, d < 7 ? { weekday: 'short' } : { month: 'short', day: 'numeric' });
}

/** Three figures: this week's workouts, the streak, and how far the plan is. */
function stats(s, today) {
  const wk = weekSummary(s, today);
  const st = streaks(s, today);
  const prog = planProgress(s, today);
  const tiles = [
    ['dumbbell', `${wk.done}/${wk.planned}`, 'This week', 'calendar'],
    ['flame', `${st.current} ${st.current === 1 ? 'day' : 'days'}`, 'Streak', 'calendar'],
    prog ? ['flag', `${prog.pct}%`, prog.started ? `Week ${prog.week} of ${prog.weeks}` : `Starts ${startsOn(prog.range.start, today)}`, 'plan']
      : ['trophy', totals(s).workouts, 'Workouts', 'calendar'],
  ];
  return `<div class="stats">${tiles.map(([ic, value, label, tab]) => `<button class="stat" data-action="go-tab" data-tab="${tab}">
    ${icon(ic)}<b class="num">${esc(value)}</b><span class="truncate">${esc(label)}</span></button>`).join('')}</div>`;
}

/**
 * Minutes per day this week. Solid bars are done (with a tick), hollow ones are planned, a moon
 * is a rest day, and today is lime. Tap a day to open it.
 */
function weekChart(s, today) {
  const wk = weekSummary(s, today);
  const letters = weekdayLetters(s.settings.weekStart, 'short');
  const bars = wk.days.map((d) => {
    const day = getDay(d.key, s);
    const plan = day?.type === 'workout' ? Math.round((day.estSec || day.minutes * 60) / 60) : day?.type === 'activity' ? day.minutes : 0;
    const done = d.status === 'done' || d.status === 'rest-done';
    return { ...d, day, done, value: done ? d.minutes || plan : plan };
  });
  const max = Math.max(20, ...bars.map((b) => b.value));
  return `<section class="card chart-card">
    <div class="chart-head"><div class="section-title">Minutes</div><div class="chart-total"><span>This week</span><b class="fig num">${wk.minutes} min</b></div></div>
    <div class="chart ${bars.some((b) => b.value) ? '' : 'is-empty'}">
      ${bars.map((b, i) => {
        const mark = b.done ? 'check' : b.day?.type === 'rest' ? 'moon' : '';
        const what = b.day?.type === 'rest' ? 'Rest day' : b.value ? `${b.value} min` : 'Nothing planned';
        return `<button class="col ${b.done ? 'is-done' : ''} ${b.value ? '' : 'is-flat'} ${b.key === today ? 'is-today' : ''}" data-action="open-day" data-key="${b.key}"
          aria-label="${esc(`${fmtLong(b.key)}: ${what}${b.done ? ', done' : ''}`)}">
          <span class="col-track"><i style="height:${Math.round((b.value / max) * 100)}%">${mark ? icon(mark) : ''}</i></span><span class="col-day">${esc(letters[i])}</span></button>`;
      }).join('')}
    </div>
  </section>`;
}

/** Heading above a card: what it is, and a way to the full plan. */
const planHead = (title) => `<div class="section-head"><div class="section-title">${esc(title)}</div><button class="section-link" data-action="go-tab" data-tab="plan">View all</button></div>`;

/** The big picture card for a workout. Tapping it opens the details; the lime button starts it. */
function workoutCard(s, key, day, { done = false } = {}) {
  const log = s.log[key];
  const n = countExercises(day);
  const facts = done
    ? [log?.durationSec ? fmtMinutes(log.durationSec) : '', log?.sets ? `${log.sets} sets` : '', log?.reps ? `${log.reps} reps` : ''].filter(Boolean)
    : [`${Math.round((day.estSec || estimateSeconds(day, EX)) / 60)} min`, `${n} exercise${n === 1 ? '' : 's'}`];
  const early = key > todayKey();
  return `<article class="card wk">
    <button class="wk-photo" data-action="open-day" data-key="${key}" aria-label="${esc(day.title)}: details">
      <i style="${workoutPhoto(day, key)}"></i>
      <span class="wk-title">${day.title.split(' · ').map(esc).join('<br>')}</span>
      <span class="wk-facts">${esc(facts.join(' · ') || 'Done')}</span>
    </button>
    ${done ? `<span class="wk-go is-done">${icon('check', 'sm bold')} Done</span>`
      : `<button class="wk-go" data-action="start-workout" data-key="${key}">${icon('play', 'sm')} ${early ? 'Start early' : 'Start'}</button>`}
    <div class="wk-foot">
      <button data-action="toggle-done" data-key="${key}">${icon(done ? 'undo-2' : 'check', 'sm')} ${done ? 'Mark as Not Done' : 'Mark as Done'}</button>
      <button data-action="open-day" data-key="${key}">${icon('list', 'sm')} Details</button>
    </div>
  </article>`;
}

function upNextCards(s, today) {
  const day = getDay(today, s);
  const done = isDone(today, s);
  const next = upNext(s, today);
  const prog = planProgress(s, today);
  const out = [];
  const section = (title, body) => out.push(`<section class="section">${planHead(title)}${body}</section>`);

  if (day?.type === 'workout') section(done ? 'Done today' : 'Today’s workout', workoutCard(s, today, day, { done }));
  else if (day?.type === 'activity') {
    section(done ? 'Done today' : 'Today', `<button class="card pressable act-head" data-action="open-day" data-key="${today}">
      <span class="act-badge lg">${icon(activityIcon(day))}</span>
      <span style="min-width:0"><span class="t-title2 truncate" style="display:block">${esc(day.title)}</span><span class="t-sub sec">${esc(activityMeta(day).join(' · '))}</span></span>
    </button>`);
  } else if (day?.type === 'rest') {
    section('Today', `<div class="card hero">
      <div class="act-head"><span class="act-badge lg">${icon('moon')}</span><div><div class="t-title2">Rest day</div><div class="t-sub sec">${esc(day.note || 'Recover and come back stronger.')}</div></div></div>
      ${done
        ? `<div class="done-banner">${icon('circle-check', 'bold')} Rest day complete <button class="btn btn-plain sm" data-action="toggle-done" data-key="${today}">Undo</button></div>`
        : `<button class="btn btn-tinted block" data-action="toggle-done" data-key="${today}">${icon('check', 'sm')} Mark Rest Day Complete</button>`}
    </div>`);
  } else if (prog && !prog.started) {
    const days = diffDays(today, prog.range.start);
    out.push(`<p class="t-callout sec" style="margin:0 4px">${esc(s.plan.name)} starts in ${days} day${days === 1 ? '' : 's'}. Here is your first workout.</p>`);
  }

  if (next && next.key !== today) section(`Up next · ${relativeLabel(next.key, today)}`, workoutCard(s, next.key, next.day));
  else if (!next && prog?.started) {
    out.push(`<div class="card hero" style="align-items:center;text-align:center">
      <div class="onboard-icon">${icon('trophy')}</div>
      <div class="t-title2">Plan complete</div>
      <p class="t-callout sec" style="margin:0">You finished ${prog.done} of ${prog.total} workouts. Ready for the next block?</p>
      <button class="btn btn-filled block" data-action="open-wizard">Create New Plan</button>
    </div>`);
  }
  return out.join('');
}

function comingUp(s, today) {
  const rows = [];
  for (let i = 1; i <= 4; i++) {
    const k = addDays(today, i);
    const d = getDay(k, s);
    if (!d) continue;
    const rest = d.type === 'rest';
    const act = d.type === 'activity';
    const st = dayStatus(k, s, today);
    rows.push(`<button class="row has-icon" data-action="open-day" data-key="${k}">
      <div class="row-icon">${icon(act ? activityIcon(d) : rest ? 'moon' : 'dumbbell')}</div>
      <div class="grow"><div class="title truncate">${esc(rest ? 'Rest Day' : d.title)}</div><div class="subtitle">${esc(relativeLabel(k, today))}${rest ? '' : ` · ${act ? esc(activityMeta(d).join(' · ')) : `${Math.round((d.estSec || 0) / 60)} min`}`}</div></div>
      ${st === 'done' || st === 'rest-done' ? `<span class="done-ink">${icon('circle-check')}</span>` : ''}
      ${icon('chevron-right', 'chev')}
    </button>`);
  }
  if (!rows.length) return '';
  return `<section class="section">
    <div class="section-head"><div class="section-title">Coming Up</div><button class="section-link" data-action="go-tab" data-tab="calendar">Calendar</button></div>
    <div class="list">${rows.join('')}</div>
  </section>`;
}
