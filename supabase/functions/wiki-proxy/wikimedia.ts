// Wikimedia etiquette requires a descriptive User-Agent identifying the app + a contact
// method (design.md §3) — the same address already published as this app's contact in
// docs/privacy-policy.html, not a personal address, since Wikimedia wants a way to reach
// whoever operates the tool.
const USER_AGENT =
  'RabbitHole/1.0 (contact: info@serkandogantekin.com; https://sdogantekin.github.io/rabbit-hole/privacy-policy.html) wiki-proxy edge function';

const ACTION_API = 'https://en.wikipedia.org/w/api.php';
// design.md names api.wikimedia.org's core v1 API, but that gateway has no "summary"
// resource (verified by hand: /core/v1/wikipedia/en/page/{title}/summary 404s; only
// bare/html/with_html exist there, none shaped like a lead extract). This is Wikipedia's
// own long-stable RESTBase mirror, which does return exactly {pageid, extract, thumbnail,
// content_urls} — verified working directly against the live API before wiring this up.
const REST_SUMMARY_API = 'https://en.wikipedia.org/api/rest_v1/page/summary';

const SEARCH_PAGE_SIZE = 50;
// Some topics have a free image on only a small share of their articles, so one page of
// results can yield too few candidates.
const MAX_SEARCHES = 5;
const MAX_CONCURRENT_SUMMARIES = 3;
const IMAGE_WIDTH = 800;
// Tried, largest first, for articles whose original image is narrower than IMAGE_WIDTH.
const SMALLER_IMAGE_WIDTHS = [500, 330, 250];
const MIN_EXTRACT_WORDS = 30;
const DEFAULT_RETRY_SECONDS = 5;

const LIST_TITLE = /^(lists?|outline|index|timeline|glossary) of\b/i;

// "<Country> at the <year> Summer Olympics": formulaic pages with little to read.
const OLYMPICS_TITLE = / at the \d{4} (Summer|Winter) Olympics$/;

// Articles that don't belong in the feed and that no general rule catches. Exact titles.
const BLOCKED_TITLES = new Set(['Alligator bait', 'Naturism', 'Nazi punk', 'Nudity']);

// Sexual anatomy, sexuality and pornography (the app is 13+). Matched against the title and
// the short description only; EXPLICIT_EXTRACT covers the extract. "sexual" alone is deliberately not a match,
// so biology articles such as "Sexual dimorphism" stay, and "phallus" only matches as the
// whole title because it is also a genus of fungi.
const SENSITIVE = new RegExp(
  '\\b(' +
    [
      'vaginas?', 'vaginal', 'vulvas?', 'vulval', 'penis(es)?', 'penile', '^phallus$', 'phallic', 'clitor(is|al)', 'labia', 'scrotum',
      'testic(le|les|ular)', 'testis', 'testes', 'foreskin', 'hymen', 'g-spot', 'erogenous', 'sex organs?',
      'sexuality', 'sexual(ly)? (intercourse|acts?|activity|practices?|positions?|arousal|stimulation|fetish(es|ism)?|desire|fantas(y|ies)|penetration|roleplay|explicit|hallucinations?)',
      'sexuali[sz]ed', '(anal|oral|group|casual|safe|child|intercrural|penetrative) sex', 'sex films?', 'sexploitation', 'casting couch', 'bugchasing', 'lolicon', 'shotacon', 'sex (acts?|positions?|toys?|work|workers?|industry|shops?|dolls?|tourism)',
      'masturbation', 'orgasms?', 'ejaculation', 'fellatio', 'cunnilingus', 'erectile', 'paraphilias?', 'bdsm',
      'prostitut(e|es|ion)', 'brothels?', 'erotic(a|ism)?', 'porn', 'porno', 'pornograph(y|ic|er|ers)', 'hentai',
    ].join('|') +
    ')\\b',
  'i',
);

// Kept short and explicit: medical and biology extracts mention anatomy and sex in passing.
const EXPLICIT_EXTRACT = new RegExp(
  '\\b(' +
    [
      'erect (penis|phallus)', '(permanent|exaggerated) erection', 'ithyphallic', 'masturbat(es?|ed|ing|ion)',
      'bestiality', 'orgasms?', 'fellatio', 'cunnilingus', 'pornographic', 'porn (stars?|actors?|actress(es)?|films?)',
      'adult (film|movie|video) (stars?|actors?|actress(es)?|performers?|directors?)',
    ].join('|') +
    ')\\b',
  'i',
);

// The checks that need nothing but the title.
export function titleRejectReason(title: string): RejectReason | null {
  if (LIST_TITLE.test(title)) return 'list';
  if (OLYMPICS_TITLE.test(title)) return 'olympics';
  if (BLOCKED_TITLES.has(title)) return 'blocked';
  if (isSensitive(title, '')) return 'sensitive';
  return null;
}

export function hasExplicitExtract(extract: string): boolean {
  return EXPLICIT_EXTRACT.test(extract);
}

export function isSensitive(title: string, description: string): boolean {
  return SENSITIVE.test(title) || SENSITIVE.test(description);
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Shared by every request in this instance: once Wikimedia asks us to back off, the other
// in-flight workers must stop too rather than each collecting its own 429.
let pausedUntil = 0;

function retryAfterMs(header: string | null): number {
  if (!header) return DEFAULT_RETRY_SECONDS * 1000;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return seconds * 1000;
  const date = Date.parse(header);
  return Number.isNaN(date) ? DEFAULT_RETRY_SECONDS * 1000 : Math.max(0, date - Date.now());
}

interface RequestBudget {
  /** Epoch ms. */
  deadline: number;
  /** How often Wikimedia told us to slow down (429, 503 or "too busy"). */
  throttled: number;
}

// Resolves to null on a permanent failure, or when the deadline leaves no time to wait and
// try again — callers return what they already have.
async function fetchJson(url: URL | string, budget: RequestBudget) {
  const { deadline } = budget;
  while (true) {
    const wait = pausedUntil - Date.now();
    if (Date.now() + Math.max(0, wait) >= deadline) return null;
    if (wait > 0) {
      await sleep(wait);
      continue;
    }

    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(deadline - Date.now()),
      });
      if (res.status === 429 || res.status === 503) {
        await res.body?.cancel();
        budget.throttled++;
        const pause = retryAfterMs(res.headers.get('retry-after'));
        pausedUntil = Math.max(pausedUntil, Date.now() + pause);
        console.warn(`[wiki-proxy] HTTP ${res.status}, backing off ${pause}ms: ${url}`);
        continue;
      }
      if (!res.ok) {
        await res.body?.cancel();
        console.warn(`[wiki-proxy] HTTP ${res.status}: ${url}`);
        return null;
      }
      const data = await res.json();
      // Search overload arrives as HTTP 200 with an error body.
      if (data?.error) {
        console.warn(`[wiki-proxy] API error ${data.error.code}: ${url}`);
        if (data.error.code !== 'cirrussearch-too-busy-error') return null;
        budget.throttled++;
        await sleep(Math.max(0, Math.min(1000, deadline - Date.now())));
        continue;
      }
      return data;
    } catch (err) {
      console.warn(`[wiki-proxy] request failed: ${err instanceof Error ? err.message : err}: ${url}`);
      return null;
    }
  }
}

export interface Candidate {
  pageid: number;
  title: string;
  /** Null when the article has no freely licensed image, or only a tiny one. */
  imageUrl: string | null;
}

interface ImagePage {
  pageid: number;
  title: string;
  thumbnail?: { source: string };
}

// When the original is narrower than the requested size, the API returns the original file's
// URL. Wikimedia throttles those for generic clients such as the app's Android image loader
// (HTTP 429), so only resized images are usable.
function resizedImageUrl(page: ImagePage): string | null {
  const source = page.thumbnail?.source;
  return source?.includes('/thumb/') ? source : null;
}

async function fetchSmallerImages(pageIds: number[], budget: RequestBudget): Promise<Map<number, string>> {
  const responses = await Promise.all(
    SMALLER_IMAGE_WIDTHS.map((width) => {
      const url = new URL(ACTION_API);
      url.search = new URLSearchParams({
        action: 'query',
        format: 'json',
        formatversion: '2',
        pageids: pageIds.join('|'),
        prop: 'pageimages',
        piprop: 'thumbnail',
        pithumbsize: String(width),
        pilimit: String(SEARCH_PAGE_SIZE),
      }).toString();
      return fetchJson(url, budget);
    }),
  );

  const images = new Map<number, string>();
  for (const data of responses) {
    for (const page of (data?.query?.pages ?? []) as ImagePage[]) {
      const imageUrl = resizedImageUrl(page);
      if (imageUrl && !images.has(page.pageid)) images.set(page.pageid, imageUrl);
    }
  }
  return images;
}

// One random page of search results, each with its card image. `pageimages` returns only
// freely licensed images by default; don't add pilicense=any. The returned URL is stored
// as is: Wikimedia serves fixed thumbnail widths and rejects a hand-built 800px one.
async function searchCandidates(searchQuery: string, budget: RequestBudget): Promise<Candidate[] | null> {
  const url = new URL(ACTION_API);
  url.search = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    generator: 'search',
    gsrsearch: searchQuery,
    gsrnamespace: '0',
    gsrsort: 'random',
    gsrlimit: String(SEARCH_PAGE_SIZE),
    prop: 'pageimages',
    piprop: 'thumbnail',
    pithumbsize: String(IMAGE_WIDTH),
    pilimit: String(SEARCH_PAGE_SIZE),
  }).toString();

  const data = await fetchJson(url, budget);
  if (!data) return null;
  const pages: ImagePage[] = data.query?.pages ?? [];
  const smallOriginals = pages.filter((page) => page.thumbnail && !resizedImageUrl(page)).map((page) => page.pageid);
  const smallerImages =
    smallOriginals.length > 0 ? await fetchSmallerImages(smallOriginals, budget) : new Map<number, string>();
  return pages.map((page) => ({
    pageid: page.pageid,
    title: page.title,
    imageUrl: resizedImageUrl(page) ?? smallerImages.get(page.pageid) ?? null,
  }));
}

interface ArticleSummary {
  type: string;
  title: string;
  description: string;
  extract: string;
  sourceUrl: string;
}

async function fetchArticleSummary(title: string, budget: RequestBudget): Promise<ArticleSummary | null> {
  const normalizedTitle = title.replaceAll(' ', '_');
  // Anonymous access to this endpoint — design.md's "personal API token for higher limits"
  // applies to api.wikimedia.org's separate gateway, which doesn't expose an equivalent
  // summary resource (see the comment on REST_SUMMARY_API above). Revisit if request
  // volume ever actually needs the higher authenticated-tier limits.
  const data = await fetchJson(`${REST_SUMMARY_API}/${encodeURIComponent(normalizedTitle)}`, budget);
  if (!data) return null;
  return {
    type: data.type ?? '',
    title: data.title,
    description: data.description ?? '',
    extract: data.extract ?? '',
    sourceUrl: data.content_urls?.desktop?.page ?? `https://en.wikipedia.org/wiki/${encodeURIComponent(normalizedTitle)}`,
  };
}

export interface FeedArticle {
  pageid: number;
  title: string;
  extract: string;
  thumbnailUrl: string;
  sourceUrl: string;
}

export type RejectReason =
  | 'list'
  | 'olympics'
  | 'blocked'
  | 'sensitive'
  | 'no-image'
  | 'not-standard'
  | 'too-short'
  | 'fetch-failed';

interface CollectOptions {
  searchQuery: string;
  count: number;
  /** Epoch ms. Whatever has been collected by then is returned. */
  deadline: number;
  /** Page ids among the candidates that need no summary request. */
  findKnown: (candidates: Candidate[]) => Promise<Set<number>>;
}

// Finds up to `count` articles good enough for the feed. The cheap checks run on the search
// result, so an article without an image never costs a summary request.
export async function collectFeedArticles({ searchQuery, count, deadline, findKnown }: CollectOptions) {
  const articles: FeedArticle[] = [];
  const rejected: Array<{ title: string; reason: RejectReason }> = [];
  const seen = new Set<number>();
  const budget: RequestBudget = { deadline, throttled: 0 };

  for (let search = 0; search < MAX_SEARCHES && articles.length < count && Date.now() < deadline; search++) {
    const results = await searchCandidates(searchQuery, budget);
    if (!results) break;

    const eligible: Array<Candidate & { imageUrl: string }> = [];
    for (const candidate of results) {
      if (seen.has(candidate.pageid)) continue;
      seen.add(candidate.pageid);
      const titleReason = titleRejectReason(candidate.title);
      if (titleReason) rejected.push({ title: candidate.title, reason: titleReason });
      else if (!candidate.imageUrl) rejected.push({ title: candidate.title, reason: 'no-image' });
      else eligible.push({ ...candidate, imageUrl: candidate.imageUrl });
    }

    const known = eligible.length > 0 ? await findKnown(eligible) : new Set<number>();
    const queue = eligible.filter((candidate) => !known.has(candidate.pageid));

    let inFlight = 0;
    const worker = async () => {
      // Counting in-flight requests keeps the workers from fetching more than `count` needs.
      while (articles.length + inFlight < count && Date.now() < deadline) {
        const candidate = queue.shift();
        if (!candidate) return;
        inFlight++;
        const summary = await fetchArticleSummary(candidate.title, budget);
        inFlight--;

        const reason = summary ? rejectReason(summary) : 'fetch-failed';
        if (!summary || reason) {
          rejected.push({ title: candidate.title, reason: reason ?? 'fetch-failed' });
          continue;
        }
        articles.push({
          pageid: candidate.pageid,
          title: summary.title,
          extract: summary.extract,
          thumbnailUrl: candidate.imageUrl,
          sourceUrl: summary.sourceUrl,
        });
      }
    };
    await Promise.all(Array.from({ length: MAX_CONCURRENT_SUMMARIES }, worker));
  }

  return { articles, rejected, throttled: budget.throttled };
}

function rejectReason(summary: ArticleSummary): RejectReason | null {
  if (summary.type !== 'standard') return 'not-standard';
  if (isSensitive(summary.title, summary.description) || hasExplicitExtract(summary.extract)) return 'sensitive';
  if (summary.extract.trim().split(/\s+/).length < MIN_EXTRACT_WORDS) return 'too-short';
  return null;
}
