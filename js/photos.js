// Workout photos: stills from the exercises' own demo videos, toned to black and white in CSS.
// Only stills without printed text are listed. Each has where the person stands in the frame
// (x, y from 0 to 1) and how far to zoom in, so the crop can put them on the right of the card.

import { EX } from './data.js';

const STILLS = {
  'bodyweight-squat': [0.55, 0.45, 1.2], 'reverse-lunge': [0.47, 0.5, 1.6], 'split-squat': [0.5, 0.45, 1.5],
  'glute-bridge': [0.5, 0.5, 1.3], 'single-leg-rdl': [0.47, 0.45, 1.6], 'pistol-squat': [0.55, 0.45, 1.6],
  'push-up': [0.4, 0.52, 1.25], 'diamond-push-up': [0.5, 0.5, 1.2], burpee: [0.55, 0.62, 1.4],
  'kb-goblet-squat': [0.49, 0.42, 1.6], 'kb-reverse-lunge': [0.53, 0.48, 1.6], 'kb-lateral-lunge': [0.49, 0.42, 1.6],
  'kb-walking-lunge': [0.56, 0.45, 1.6], 'kb-sumo-deadlift': [0.5, 0.42, 1.6], 'kb-rdl': [0.47, 0.45, 1.5],
  'kb-single-leg-deadlift': [0.5, 0.4, 1.6], 'kb-swing': [0.47, 0.42, 1.6], 'kb-single-arm-swing': [0.47, 0.42, 1.6],
  'kb-clean': [0.52, 0.45, 1.6], 'kb-clean-and-press': [0.48, 0.45, 1.6], 'kb-snatch': [0.5, 0.42, 1.5],
  'kb-turkish-get-up': [0.6, 0.6, 1.4], 'kb-floor-press': [0.62, 0.55, 1.2], 'kb-bottoms-up-floor-press': [0.62, 0.55, 1.2],
  'kb-half-kneeling-press': [0.42, 0.48, 1.4], 'kb-press': [0.47, 0.42, 1.6], 'kb-push-press': [0.5, 0.42, 1.5],
  'kb-bottoms-up-press': [0.43, 0.48, 1.5], 'db-goblet-squat': [0.46, 0.42, 1.6], 'db-reverse-lunge': [0.45, 0.48, 1.6],
  'db-walking-lunge': [0.56, 0.45, 1.5], 'db-split-squat': [0.52, 0.42, 1.6], 'db-rdl': [0.58, 0.48, 1.3],
  'db-single-leg-rdl': [0.47, 0.42, 1.6], 'db-floor-press': [0.6, 0.48, 1.25], 'db-alternating-floor-press': [0.55, 0.5, 1.2],
  'db-shoulder-press': [0.48, 0.45, 1.2], 'db-overhead-triceps': [0.55, 0.48, 1.5], 'db-bent-over-row': [0.52, 0.48, 1.6],
  'db-reverse-fly': [0.46, 0.42, 1.5], 'db-renegade-row': [0.52, 0.42, 1.2], 'db-thruster': [0.5, 0.42, 1.5],
  'db-clean-and-press': [0.5, 0.48, 1.5], 'db-man-maker': [0.62, 0.42, 1.25], 'band-split-squat': [0.6, 0.48, 1.4],
  'band-good-morning': [0.45, 0.42, 1.6], 'band-glute-bridge': [0.55, 0.52, 1.3], 'band-shoulder-press': [0.45, 0.45, 1.5],
  'band-lateral-raise': [0.48, 0.42, 1.4], 'band-triceps-pushdown': [0.58, 0.48, 1.4], 'band-pull-apart': [0.5, 0.42, 1.4],
  'slider-reverse-lunge': [0.5, 0.45, 1.6], 'slider-lateral-lunge': [0.46, 0.48, 1.5], 'slider-hamstring-curl': [0.42, 0.62, 1.4],
  'slider-push-up': [0.48, 0.62, 1.4],
};

// When none of a day's exercises has a clean still, use one that suits its focus
const BY_FOCUS = {
  lower: ['kb-goblet-squat', 'db-split-squat', 'kb-swing', 'bodyweight-squat'],
  upper: ['db-shoulder-press', 'kb-floor-press', 'db-renegade-row', 'push-up'],
  core: ['db-man-maker', 'kb-turkish-get-up', 'diamond-push-up'],
  other: ['db-man-maker', 'kb-snatch', 'burpee', 'kb-swing', 'db-renegade-row'],
};

const SHAPE = 1.62;    // width / height of .wk-photo in app.css
const PERSON_X = 0.7;  // where on the card the person should land

/** Inline style for a still of one exercise with the person in the middle, or '' if none is clean. */
export function exercisePhoto(exId, shape) {
  const spot = STILLS[exId];
  if (!spot || !EX[exId]?.video?.youtubeId) return '';
  const [x, y, zoom] = spot, tall = zoom * 0.86, w = tall * (16 / 9) / shape;   // picture size over box size
  const px = w === 1 ? 0.5 : clamp((0.5 - x * w) / (1 - w)), py = tall === 1 ? 0.5 : clamp((0.5 - y * tall) / (1 - tall));
  return `background-image:url(https://i.ytimg.com/vi/${EX[exId].video.youtubeId}/maxresdefault.jpg);background-size:auto ${(tall * 100).toFixed(0)}%;background-position:${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%`;
}

const clamp = (v) => Math.min(1, Math.max(0, v));

/** Inline style for a workout's photo. The same date always gets the same picture. */
export function workoutPhoto(day, key) {
  const ids = [...new Set((day.blocks || []).filter((b) => b.kind === 'main' || b.kind === 'finisher').flatMap((b) => b.items.map((i) => i.exId)))].filter((id) => STILLS[id]);
  const pool = ids.length ? ids : BY_FOCUS[day.focus] || BY_FOCUS.other;
  const pick = pool[[...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7) % pool.length];
  const [x, y, zoom] = STILLS[pick];
  const tall = zoom * (9 / 16) * SHAPE;   // picture height over card height
  const px = clamp((PERSON_X - x * zoom) / (1 - zoom));
  const py = clamp((0.5 - y * tall) / (1 - tall));
  return `background-image:url(https://i.ytimg.com/vi/${EX[pick].video.youtubeId}/maxresdefault.jpg);background-size:${zoom * 100}% auto;background-position:${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%`;
}
