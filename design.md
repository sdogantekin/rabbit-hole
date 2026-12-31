# design.md — RabbitHole (working name)

Companion to `requirements.md` (what/why) and `CLAUDE.md` (conventions/guardrails). This file covers how it's built: architecture, data model, the recommendation and quiz algorithms, and the visual/UX direction for use with Claude Design.

## 1. System architecture

```
[Expo app] --(auth, reads/writes)--> [Supabase Postgres + Auth]
[Expo app] --(HTTPS)--> [Supabase Edge Function: wiki-proxy] --> [Wikimedia REST API]
[Expo app] --(HTTPS)--> [Supabase Edge Function: generate-quiz] --> [Claude API]
[Swipe event] --> [Supabase Edge Function: score-swipe] --> [updates user_interests weights]
```

The client never talks to Wikimedia or Claude directly. Everything content- or AI-related goes through an Edge Function so caching, rate-limit etiquette, and prompt-grounding rules live in one place instead of being re-implemented per screen.

## 2. Data model (Postgres, via Supabase)

- **profiles** — user_id, display_name, avatar_url, locale, is_premium, streak_count, longest_streak, last_active_date, discovery_score, level
- **interest_categories** — id, slug, label, icon, search_query (curated, not auto-generated), wikipedia_category_seed (no longer used, kept for rollback)
- **user_interests** — user_id, category_id, weight (float, this is the core personalization signal)
- **articles_cache** — wikipedia_pageid, title, extract, thumbnail_url, source_url, categories (array), lang, cached_at, ttl_expires_at, in_feed (passed the feed filters in §3)
- **dig_doors** — article_pageid, lang, position (1-3), door_pageid, hook. Three doors per article for Dig (§7); public read, written only by migrations
- **dig_starts** — article_pageid, lang, daily_door_pageid (the door whose sentence the daily notification uses; null means the card is never sent). The feed cards a Dig journey can start from (§7); public read, written only by migrations. `get_dig_cards` picks the ones the reader hasn't swiped, `get_dig_path` returns every door below one card
- **dig_photos** — article_pageid, lang, file_name, file_page_url, author, license, license_url, is_shareable, needs_credit. Who made a Dig article's photo, from Wikimedia's imageinfo; used only on the shared picture of a trail; public read, written only by migrations
- **swipes** — id, user_id, article_pageid, direction (like/skip), category_id, created_at
- **saved_articles** — user_id, article_pageid, saved_at (derived from likes, kept separate for a clean "saved" view)
- **quiz_sessions** — id, user_id, created_at, score, total_questions
- **quiz_questions** — id, quiz_session_id, article_pageid, question_text, options (array), correct_option_index, user_answer_index
- **badges** — id, slug, label, icon, criteria_description
- **user_badges** — user_id, badge_id, earned_at
- **shares** — id, user_id, article_pageid, platform, created_at

## 3. Wikipedia integration

- Use the Wikimedia REST API (`api.wikimedia.org/core/v1/wikipedia/{lang}/page/{title}/summary`) for card content: it already returns a short lead extract plus a thumbnail, so no LLM rewriting is needed for the feed itself.
- Use the search endpoint (`.../search/page?q=...`) for the in-app search/browse feature.
- **Finding candidates:** `wiki-proxy` runs each topic's curated `search_query` through the Action API (`generator=search`, `gsrsort=random`, `prop=pageimages`), so one request returns up to 50 articles with their card images. Most topics combine `articletopic:` with `hastemplate:"Good article"` (some also accept `Featured article`); topics where that fits badly use a curated `incategory:` list. Don't use `deepcat:`, it returns unrelated articles. Search can fail with HTTP 200 and a "too busy" error body, which is retried.
- **Card images:** ask for an 800px thumbnail and store the URL the API returns (usually 960px wide). Wikimedia only serves fixed widths, so never build a thumbnail URL by hand. If the original is smaller than that, the API returns the original file's URL, which Wikimedia throttles for Android clients; `wiki-proxy` then asks for 500, 330 and 250px instead and skips the article if none of them gives a resized image. `pageimages` returns freely licensed images only; don't add `pilicense=any`.
- **Feed filters:** an article enters the feed (`articles_cache.in_feed = true`) only if it has an image, isn't a "List of…"-style page or a "<Country> at the <year> Olympics" page, has summary type `standard`, has an extract of at least 30 words, and isn't about sexual anatomy, sexuality or pornography (matched on title and short description; the extract is only checked against a short list of explicit terms, so medical and biology articles stay). A few single titles are blocked by name in `BLOCKED_TITLES` in `wiki-proxy/wikimedia.ts`. Rows that don't qualify are kept, because saved articles, quizzes and badges read them.
- **Rate limits and etiquette:** register a Wikimedia developer account and use a personal API token for the authenticated tier (materially higher hourly limit than anonymous access). Always send a descriptive User-Agent identifying the app and a contact method, per Wikimedia's etiquette expectations. Cache aggressively in `articles_cache` with a multi-week TTL since encyclopedia content doesn't change fast, so the app should rarely need to re-fetch the same article. `wiki-proxy` makes at most 3 summary requests at once and `get-feed` refills at most 2 topics at once. A 429 is logged and its `Retry-After` honoured within the call's time limit (at most 4 seconds per topic from `get-feed`, longer when filling the pool); after that the call returns what it has. All refills in one `get-feed` request share 6 seconds, and topics that miss it are refilled by a later request.
- **Attribution (legal requirement, not styling):** every card and every shared image must credit Wikipedia and link to the source article and its CC BY-SA license. Images from Wikimedia Commons often carry separate authorship/licensing and should be checked via the image info metadata rather than assumed to inherit the article's license.
- **Trademark:** don't use "Wikipedia," "Wiki," or Wikimedia's logo in the app's name, icon, or marketing in a way that could imply official affiliation.

## 4. Recommendation algorithm

**v1 — category-weighted sampling (rule-based, no ML infra needed):**
- Onboarding sets initial weight 1.0 on each chosen interest category.
- Like: increase weight on the article's categories by a small delta, capped.
- Skip: decrease weight by a smaller delta, floored above zero so a category never fully disappears (avoids permanently losing a topic a user might warm back up to). A category the user picked never goes below 0.5 (a trigger on `user_interests`); the others go down to 0.1.
- Next card batch: sample categories proportionally to current weights (weighted random, not strict top-N, to keep the feed feeling varied), then pull unseen cached articles from those categories.
- Reserve roughly 10% of each batch for categories outside the user's current top weights, so the feed keeps surfacing new interests instead of narrowing into a filter bubble. This is a classic exploration-vs-exploitation tradeoff; a simple fixed percentage is enough for v1, no need for a full bandit algorithm yet.

**v2 — embedding-based similarity:** once there's a large enough cached article pool, embed article extracts and score candidates against a centroid of the user's liked-article embeddings (Supabase supports pgvector for this). This moves personalization from coarse categories to actual topic similarity, so liking several articles about black holes can surface general relativity even if it's filed under a different top-level category.

## 5. Quiz generation

- Trigger: user opens Quiz Mode, or the app proactively offers it after a threshold of likes (e.g. every 10).
- Input to the `generate-quiz` Edge Function: the extracts of the last 10-15 liked articles, nothing else.
- Prompt design must explicitly instruct the model to generate questions answerable only from the given extracts and to never introduce outside facts; this is both a product requirement and an engineering guardrail (see `CLAUDE.md`).
- Cache generated quizzes per article-set so retries don't regenerate from scratch, but allow a reshuffle option for variety.

### 5.1 Provider-agnostic LLM layer

This is a structured, short-form generation task (extracts in, JSON quiz questions out), which makes it a reasonable place to swap providers for cost or latency without touching the rest of the app. Design it as an adapter, not a direct SDK call:

```
/supabase/functions/_shared/llm/
  provider.ts             defines LLMProvider interface + a factory that reads
                          an env var (LLM_PROVIDER=anthropic|qwen|deepseek|...)
                          and returns the matching adapter
  anthropic-provider.ts   native Anthropic Messages API call
  openai-compatible-provider.ts
                          generic adapter configured with a base URL + model name +
                          API key; covers Qwen and DeepSeek (and most other
                          cost-competitive providers) since they expose an
                          OpenAI-compatible chat completions endpoint, so one
                          adapter handles all of them via config, not per-provider code
```

- `generate-quiz` calls `LLMProvider.generateQuizQuestions(extracts, count)` and never touches a provider SDK directly, so switching providers is a config change, not a code change.
- Each provider's API key is a separate Supabase secret (`ANTHROPIC_API_KEY`, `QWEN_API_KEY`, `DEEPSEEK_API_KEY`); the factory only reads the one it needs for the active provider.
- Validate every response (regardless of provider) against a strict schema (e.g. zod) for question structure before accepting it. Malformed output is rejected and retried once; a persistent failure falls back to the Anthropic adapter for that request rather than surfacing an error to the user, since availability matters more than which model answered.
- **Cost and performance are not the only switching criteria; grounding fidelity is the one that actually matters for this product.** A cheaper model that occasionally invents a fact outside the source extract is not an acceptable trade for lower cost. Before flipping the default provider in production, run it against a small fixed eval set (a handful of known extract-to-expected-question-quality pairs) and confirm it holds up on "never introduce outside facts" specifically, not just on general answer quality. Keep this eval set checked into the repo so it's easy to re-run whenever a new provider or model version is considered.
- It's fine to run different providers for different use cases later (e.g. a cheaper model for a first-pass draft, Claude for a periodic quality spot-check) but that's a v2+ optimization, not a v1 requirement. v1 just needs the adapter boundary in place so the choice isn't locked into a single vendor's SDK.

## 6. Gamification mechanics

- **Streak:** counts consecutive days with at least one swipe; resets on a missed day (streak protection is a premium feature, not free-tier default).
- **Discovery score / XP:** small amount per swipe, larger amount per correct quiz answer, so quiz performance meaningfully outweighs pure swipe volume.
- **Badges:** tied to real behavior, e.g. a category-mastery badge after N likes in one category, a quiz-accuracy badge after a high-score streak. Avoid badges for trivial actions like "opened the app," which cheapen the whole system.
- **Levels:** derived from cumulative discovery score, mostly cosmetic but gives long-term users something to climb toward.

## 7. Screen-by-screen UX flow

1. **Onboarding:** short value-prop intro, then interest category selection (grid of cards with icon + label), minimum selection enforced before continuing.
2. **Feed (home tab):** full-screen swipe deck. Card shows image, title, extract, category tag, attribution footer. Tap expands to a scrollable reader view with the fuller extract and a link to the full Wikipedia article. Until the first swipe, two small labels on the picture show which way is pass and which is like; that is remembered on the device only. Button-based like/skip controls sit below the deck as an accessibility alternative to the gesture.
   - **Dig (`constants/dig.ts`, on in every build profile):** a card with doors in `dig_doors` gets a "Dig deeper" row above its Wikipedia credit, and pulling the card down does the same. It counts as a like. The reader picks one of three doors per step, at most three steps down. The top bar shows the way so far; the back arrow (and Android's back button) goes one page up, "Finish" opens the trail, and a path that ends early offers the previous doors again. From the trail the reader returns to the next card. Doors are generated and read by hand outside the app; the app only reads them. About one feed card in four is a start card, the first one third in the deck; when none are left the feed goes on without them. The client mixes unswiped ones from `get_dig_cards` into each batch, chosen interests first, so `get-feed` and older app versions don't change.
   - **Sharing a trail:** the trail screen shares a picture of the path, a short text and a link (`/rabbit-hole/d/?id=<start article>&to=<last article>`, page in `docs/d`: Dig itself, playable in the browser for people without the app; its paths are static files written by `scripts/export-dig-web.mjs`, to be run again when doors change) that carries only those two numbers. The link opens that card's first doors with a note saying where the friend ended up, and the reader's own trail screen compares the two ends; neither shows the friend's path, and neither is on the shared picture. A `to` that is missing, malformed or not an article this card leads to is ignored; when Dig is off or the card has no doors it opens the article. A photo goes on the picture only when `dig_photos` says its licence is free and its details are known, otherwise its place stays an empty heptagon. Photographers whose licence asks for it are credited under the picture, not on the app's own screens.
   - **Daily dig:** at most one notification a day, off until the user agrees. It is planned on the phone with `expo-notifications`; there is no push token and no server part (`lib/daily-dig.ts`). Opening the app cancels today's and, once a day, plans one for each of the next seven days from tomorrow, so it only arrives on days without an open and stops after a week away. The title is the card, the text is the sentence of its `daily_door_pageid`. Cards are unswiped, never sent before, chosen interests first; when none are left nothing is sent. Without a connection the old plan stays. Planned cards stay out of the feed. Tapping opens `/dig/[id]` with that door first. The app asks once, on the way back to the feed from a dig at least two steps deep, and only then the system does; it never shows together with the rating request or a badge or level sheet. Profile has the switch and three times (8:30, 12:30, 19:00). The plan, the sent list and the settings stay on the device; logging out or deleting the account cancels the plan.
   - **First quiz message:** once per user, below the buttons, when there are enough likes for a quiz and none was ever taken (`components/quiz/FirstQuizHint.tsx`). It leaves after three cards, waits for badge, level, rating and Daily dig windows, and puts a dot on the Quiz tab until that tab is opened. Remembered on the device only, no analytics event.
3. **Quiz tab:** shows quiz availability status ("Quiz ready: 12 articles to draw from"), a start button, then a one-question-at-a-time multiple-choice flow with immediate right/wrong feedback, ending in a score summary and XP awarded. Below it, "Your quizzes" lists the user's completed quizzes (latest five, then "See all") with date, score and how many friends played a shared one; a shared quiz that friends played since it was last opened says "1 new" and puts the dot on the Quiz tab (last seen counts are per user, on the device only, no push); tapping one opens a review screen with every question, the user's answer, the correct answer, a link to the article, sharing, and friends' scores. "Played" lists other people's shared quizzes the user has played.
4. **Profile tab:** streak, discovery score, level, badge case, interest weight breakdown (a simple bar chart per category), saved articles list, settings (edit interests, premium status, privacy/consent controls).
   - **Rating request:** Google's own window (`expo-store-review`), with nothing shown before it and no button. Asked for after the third Dig step on the way back to the feed, or on leaving the result of a quiz with at least 80% right, and only when the app was opened on 2 different days, 15 cards were swiped, the last request is 45 days old, nothing failed in this session and no badge or level sheet is due (`lib/review-rules.ts`). The counters stay on the device. About has a link to the Play Store page.
5. **Share flow:** triggered from a card's share button or from the reader view; renders the card as a shareable image via `react-native-view-shot`, opens the native share sheet.

## 8. Visual design direction (for Claude Design)

- **Mood:** calm curiosity rather than dopamine-loop urgency. This app is competing on "makes you smarter," not "makes you doomscroll," and the visual tone should say that even though the interaction pattern (swipe) is borrowed from apps that do the opposite.
- **Card anatomy:** generous image area up top, clear title, 2-3 line extract, small category chip, small attribution line pinned to the bottom edge (never crowded out by content above it).
- **Typography:** a serif or humanist display face for article titles reinforces "encyclopedia," paired with a clean sans-serif for body text and UI chrome.
- **Color:** a restrained palette with one accent color per top-level interest category, used consistently (e.g. science cards always tinted the same accent) so the category becomes visually recognizable before the user even reads the chip.
- **Motion:** the swipe gesture itself should feel physical (spring-based release, slight rotation as the card is dragged) via Reanimated; avoid generic tinder-clone rotation values, tune them so it feels distinct.
- **Quiz mode:** visually calmer and more focused than the feed. No swipe gesture here; it's a deliberate, one-question-at-a-time reading experience.

## 9. Accessibility and localization notes

- All swipe actions need equivalent tap-button controls.
- Sufficient color contrast on category accent colors against both card backgrounds and text.
- Don't hardcode English strings inline; route through a localization layer even in v1 to avoid a painful retrofit for v2's first additional language.
