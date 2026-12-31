// The daily notification: one sentence from a card that can be dug into. Planned on the phone.
export const DAILY_DIG_DAYS = 7;

// Asked about after a dig at least this deep.
export const DAILY_DIG_PROMPT_DEPTH = 2;

export const DAILY_DIG_CHANNEL = 'daily-dig';

export const DAILY_DIG_TIMES = {
  morning: { hour: 8, minute: 30 },
  midday: { hour: 12, minute: 30 },
  evening: { hour: 19, minute: 0 },
} as const;

export type DailyDigTime = keyof typeof DAILY_DIG_TIMES;
