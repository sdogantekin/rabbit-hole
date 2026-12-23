// The user is waiting on get-feed, so all refills in one request share this time budget.
// Topics that miss it are refilled by a later request.
const TOTAL_BUDGET_MS = 6_000;
const MAX_TOPIC_MS = 4_000;
// Left over for wiki-proxy to start up and save what it found.
const OVERHEAD_MS = 1_000;
// wiki-proxy limits its own Wikimedia requests per call, so parallel calls multiply them.
const MAX_CONCURRENT_REFILLS = 2;

type InvokeWikiProxy = (body: { categoryId: string; count: number; maxDurationMs: number }) => Promise<unknown>;

// Returns a refill function that never settles later than the shared budget allows. A call
// still running at that point is left to finish, so its articles are there next time.
export function createRefiller(invokeWikiProxy: InvokeWikiProxy) {
  const deadline = Date.now() + TOTAL_BUDGET_MS;
  const waiting: Array<() => void> = [];
  let active = 0;

  return async (categoryId: string, count: number): Promise<void> => {
    if (active >= MAX_CONCURRENT_REFILLS) {
      await new Promise<void>((resolve) => waiting.push(resolve));
    } else {
      active++;
    }

    const remaining = deadline - Date.now();
    if (remaining > OVERHEAD_MS) {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const outOfTime = new Promise<void>((resolve) => {
        timer = setTimeout(resolve, remaining);
      });
      const call = invokeWikiProxy({
        categoryId,
        count,
        maxDurationMs: Math.min(MAX_TOPIC_MS, remaining - OVERHEAD_MS),
      }).catch((err) => console.warn(`[get-feed] refill failed for ${categoryId}: ${err}`));
      await Promise.race([call, outOfTime]);
      clearTimeout(timer);
    }

    // Hand the slot straight to the next in line, if any.
    const next = waiting.shift();
    if (next) next();
    else active--;
  };
}
