// Dig: from a card, down through one of three related articles ("doors"), at most three levels.
// Development builds only. Store builds use the "production" profile in eas.json, which doesn't
// set the variable; the "preview" profile (test APK) does.
export const DIG_ENABLED = __DEV__ || process.env.EXPO_PUBLIC_DIG_ENABLED === '1';

// One in this many feed cards can be dug into; the first one comes third.
export const DIG_CARD_INTERVAL = 6;
export const DIG_FIRST_CARD_INDEX = 2;

// The doors of this many cards from the top are loaded ahead.
export const DIG_PREFETCH_COUNT = 4;

export const DIG_MAX_DEPTH = 3;

// Shared trails link to docs/d, like shared quizzes link to docs/q (see constants/quiz.ts).
export const DIG_LINK_PATH = '/rabbit-hole/d';
export const DIG_LINK_BASE = `https://sdogantekin.github.io${DIG_LINK_PATH}/`;

export interface DigPalette {
  background: string;
  text: string;
  /** Paper layers, from the outer light one to the dark one in the middle. */
  layers: readonly [string, string, string, string, string];
}

// Index = depth. 0 is the surface, used for pictures of the card the journey starts from.
export const DIG_PALETTES: readonly DigPalette[] = [
  { background: '#fcf3ed', text: '#1e1a16', layers: ['#a9b9a5', '#86a08c', '#5f8371', '#b4552f', '#17302a'] },
  { background: '#5f8371', text: '#ffffff', layers: ['#d5dfcf', '#a9b9a5', '#7d9a87', '#46695a', '#17302a'] },
  { background: '#a34a28', text: '#ffffff', layers: ['#f0c9ad', '#dd9468', '#c4683c', '#8c3c1e', '#3d1a10'] },
  { background: '#17302a', text: '#eef3ea', layers: ['#8fa897', '#5f8371', '#3a5c4e', '#254238', '#0c1a16'] },
];

export const digColors = {
  paper: '#fcf3ed',
  row: '#fbe5d6',
  rowTitle: '#3d1a10',
  rowText: '#8c3c1e',
  doorTitle: '#2f6a4a',
  oddDoorTitle: '#a4441f',
  trailHeader: '#bdc9b7',
  trailHeaderText: '#17302a',
  trailStops: ['#5f8371', '#46695a', '#a34a28', '#17302a'],
  trailFooter: '#0f211c',
} as const;

// Points of a seven-sided shape around the middle of a 200x200 box.
export function heptagon(radius: number, rotation = 0): string {
  return Array.from({ length: 7 }, (_, i) => {
    const angle = (i / 7) * 2 * Math.PI - Math.PI / 2 + rotation;
    return `${(100 + radius * Math.cos(angle)).toFixed(1)},${(100 + radius * Math.sin(angle)).toFixed(1)}`;
  }).join(' ');
}
