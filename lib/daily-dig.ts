import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { DAILY_DIG_CHANNEL, DAILY_DIG_DAYS, DAILY_DIG_PROMPT_DEPTH, DAILY_DIG_TIMES, type DailyDigTime } from '@/constants/daily-dig';
import { DIG_ENABLED } from '@/constants/dig';
import { t } from '@/lib/localization';
import { useAuthStore } from '@/lib/store/auth-store';
import { useBadgeCelebrationStore } from '@/lib/store/badge-celebration-store';
import { useDailyDigStore, type DailyDig, type PlannedDig } from '@/lib/store/daily-dig-store';
import { useFeedStore } from '@/lib/store/feed-store';
import { useLevelUpStore } from '@/lib/store/level-up-store';
import { fetchDailyDigs } from '@/lib/supabase/queries/dig';

const store = useDailyDigStore;

const ID_PREFIX = 'daily-dig-';
const PROMPT_DELAY_MS = 800;

const SAMPLE: DailyDig = {
  pageId: 268115,
  doorId: 40112,
  title: 'Ocelot',
  hook: 'Painter Salvador Dalí had a pet ocelot that even sailed with him.',
};

// One id per day: planning a day again replaces its notification, so there is never a second one.
function dayId(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${ID_PREFIX}${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function atTime(day: Date, time: DailyDigTime): Date {
  const { hour, minute } = DAILY_DIG_TIMES[time];
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute);
}

// Everything that touches the plan runs one after the other.
let queue: Promise<void> = Promise.resolve();
function inOrder(job: () => Promise<void>): Promise<void> {
  queue = queue.then(job).catch((error) => console.warn('[daily-dig]', error));
  return queue;
}

async function schedule(dig: DailyDig, identifier: string, date: Date) {
  await Notifications.scheduleNotificationAsync({
    identifier,
    content: { title: dig.title, body: dig.hook, data: { pageId: dig.pageId, doorId: dig.doorId } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: DAILY_DIG_CHANNEL },
  });
}

async function scheduleDay(dig: DailyDig, day: Date) {
  const { time, plan } = store.getState();
  const date = atTime(day, time);
  const id = dayId(date);
  await schedule(dig, id, date);
  const { pageId, doorId, title, hook } = dig;
  const planned: PlannedDig = { pageId, doorId, title, hook, fireAt: date.getTime() };
  store.setState({ plan: [...plan.filter((other) => dayId(new Date(other.fireAt)) !== id), planned] });
}

async function cancelAllExcept(keep: Set<string>) {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const old = scheduled.map((request) => request.identifier).filter((id) => id.startsWith(ID_PREFIX) && !keep.has(id));
  await Promise.all(old.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
}

async function clearPlan() {
  await cancelAllExcept(new Set());
  store.setState({ plan: [], plannedOn: null });
}

// The app was opened, so today's notification is not needed. Needs no connection.
async function settleToday() {
  const today = dayId(new Date());
  const now = Date.now();
  await Notifications.cancelScheduledNotificationAsync(today);
  const { plan, sentPageIds } = store.getState();
  const sent = plan.filter((dig) => dig.fireAt <= now).map((dig) => dig.pageId);
  store.setState({
    sentPageIds: [...new Set([...sentPageIds, ...sent])],
    plan: plan.filter((dig) => dig.fireAt > now && dayId(new Date(dig.fireAt)) !== today),
  });
}

/** Call when the app is opened. Plans one notification a day for the next seven days, from tomorrow. */
export function syncDailyDig(): Promise<void> {
  return inOrder(async () => {
    if (!DIG_ENABLED || !store.getState().isEnabled) return;
    await settleToday();
    if (!(await isDailyDigAllowed())) return clearPlan();

    const today = dayId(new Date());
    if (!useAuthStore.getState().session || store.getState().plannedOn === today) return;

    // Throws without a connection; the old plan then stays as it is.
    const found = await fetchDailyDigs();
    const taken = new Set([
      ...store.getState().sentPageIds,
      ...useFeedStore.getState().deck.map((card) => card.pageId),
    ]);
    const digs = found.filter((dig) => !taken.has(dig.pageId)).slice(0, DAILY_DIG_DAYS);

    const now = new Date();
    const days = digs.map((_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1 + i));
    for (const [i, dig] of digs.entries()) await scheduleDay(dig, days[i]);

    // Only now the days that got no new card.
    const kept = new Set(days.map(dayId));
    await cancelAllExcept(kept);
    store.setState({ plan: store.getState().plan.filter((dig) => kept.has(dayId(new Date(dig.fireAt)))), plannedOn: today });
  });
}

/** Turns it on, asking for the system's permission when needed. Resolves to whether notifications can be shown. */
export async function turnOnDailyDig(): Promise<boolean> {
  await createChannel();
  const isAllowed = (await isDailyDigAllowed()) || (await requestPermission());
  store.setState({ isEnabled: true, isAsked: true });
  syncDailyDig();
  return isAllowed;
}

export function turnOffDailyDig(): Promise<void> {
  store.setState({ isEnabled: false, isAsked: true });
  return inOrder(clearPlan);
}

/** Moves the planned notifications to another time of day. Needs no connection. */
export function setDailyDigTime(time: DailyDigTime): Promise<void> {
  store.setState({ time });
  return inOrder(async () => {
    for (const dig of store.getState().plan) await scheduleDay(dig, new Date(dig.fireAt));
  });
}

/** For logging out and deleting the account: nothing planned stays, and nothing already shown either. */
export function stopDailyDig(): Promise<void> {
  return inOrder(async () => {
    await clearPlan();
    await Notifications.dismissAllNotificationsAsync();
  });
}

export async function isDailyDigAllowed(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

async function requestPermission(): Promise<boolean> {
  const { granted } = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return granted;
}

// Android 13 only asks for permission once a channel exists.
async function createChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(DAILY_DIG_CHANNEL, {
    name: t('dailyDig.title'),
    importance: Notifications.AndroidImportance.DEFAULT,
    showBadge: false,
  });
}

/**
 * Asks once, after a dig that went deep enough, whether the user wants a daily one. Returns false
 * when there is nothing to ask, so something else may come up instead.
 */
export function askDailyDigSoon(deepest: number): boolean {
  const { isLoaded, isAsked, isEnabled } = store.getState();
  if (!isLoaded || isAsked || isEnabled || deepest < DAILY_DIG_PROMPT_DEPTH) return false;
  // The feed should be there first. A badge or a new level goes before; then the next dig asks.
  setTimeout(() => {
    const isCelebrating =
      useBadgeCelebrationStore.getState().pendingBadgeIds.length > 0 || useLevelUpStore.getState().newLevel !== null;
    if (!isCelebrating) store.setState({ isPromptOpen: true });
  }, PROMPT_DELAY_MS);
  return true;
}

/** Development only: a real card, ten seconds from now. */
export async function sendSampleDailyDig() {
  await createChannel();
  if (!(await isDailyDigAllowed()) && !(await requestPermission())) return;
  await schedule(SAMPLE, `sample-${Date.now()}`, new Date(Date.now() + 10_000));
}
