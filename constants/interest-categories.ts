export interface InterestCategory {
  /** Matches interest_categories.id in Postgres (text PK, equal to slug for v1). */
  id: string;
  slug: string;
  label: string;
  /** Ionicons name, bundled with Expo. */
  icon: string;
  /** CirrusSearch query wiki-proxy draws this topic's feed candidates from. */
  searchQuery: string;
  /** Hue (degrees) for the accent/tint pair in constants/theme.ts — evenly spaced. */
  hue: number;
}

export const MIN_INTEREST_SELECTION = 3;

// Shared between the client (lib/supabase/queries/user-interests.ts) and score-swipe —
// design.md §4's "floor" (a category never fully disappears) and "cap" on interest weight.
// A category the user picked starts at BASELINE_WEIGHT; one they only swiped on starts at
// WEIGHT_FLOOR. apply_interest_weight_delta nudges either up/down per swipe within
// [WEIGHT_FLOOR, WEIGHT_CAP].
export const WEIGHT_FLOOR = 0.1;
export const WEIGHT_CAP = 5.0;
export const BASELINE_WEIGHT = 1.0;

// Curated, not auto-generated from raw Wikipedia categories (see CLAUDE.md).
// Keep this in sync with supabase/migrations/20260904232051_init_onboarding_schema.sql and
// supabase/migrations/20260918120000_add_interest_categories.sql, and searchQuery in sync
// with supabase/migrations/20261223100000_feed_search_query_and_in_feed.sql.
// Hues are recomputed evenly across the full list any time a category is added or removed
// (currently 360/18 = 20° apart) — not appended ad hoc — to keep the accent/tint spread even.
export const INTEREST_CATEGORIES: InterestCategory[] = [
  {
    id: 'science',
    slug: 'science',
    label: 'Science',
    icon: 'flask-outline',
    searchQuery:
      'articletopic:physics|chemistry|mathematics -articletopic:biology hastemplate:"Good article|Featured article"',
    hue: 0,
  },
  {
    id: 'history',
    slug: 'history',
    label: 'History',
    icon: 'time-outline',
    searchQuery:
      'articletopic:history -articletopic:biography -articletopic:philosophy-and-religion|literature hastemplate:"Good article"',
    hue: 20,
  },
  {
    id: 'arts-literature',
    slug: 'arts-literature',
    label: 'Arts & Literature',
    icon: 'color-palette-outline',
    searchQuery:
      'articletopic:visual-arts|literature -articletopic:architecture hastemplate:"Good article|Featured article"',
    hue: 40,
  },
  {
    id: 'technology',
    slug: 'technology',
    label: 'Technology',
    icon: 'hardware-chip-outline',
    searchQuery:
      'articletopic:computing|technology -articletopic:transportation -articletopic:military-and-warfare hastemplate:"Good article|Featured article"',
    hue: 60,
  },
  {
    id: 'space',
    slug: 'space',
    label: 'Space & Astronomy',
    icon: 'planet-outline',
    searchQuery:
      'articletopic:space hastemplate:"Good article"',
    hue: 80,
  },
  {
    id: 'nature',
    slug: 'nature',
    label: 'Nature & Wildlife',
    icon: 'leaf-outline',
    searchQuery:
      'articletopic:biology hastemplate:"Good article"',
    hue: 100,
  },
  {
    id: 'geography',
    slug: 'geography',
    label: 'Geography & Places',
    icon: 'earth-outline',
    searchQuery:
      'articletopic:geographical -articletopic:architecture hastemplate:"Good article"',
    hue: 120,
  },
  {
    id: 'philosophy',
    slug: 'philosophy',
    label: 'Philosophy',
    icon: 'bulb-outline',
    searchQuery:
      'incategory:"Concepts in ethics|Concepts in metaphysics|Concepts in epistemology|Thought experiments|Paradoxes|Philosophical theories|Ancient Greek philosophers|Stoicism|Existentialism|Existentialists|Enlightenment philosophers|Philosophical concepts|Ancient Greek ethicists|Epicurean philosophers|Philosophers of mind"',
    hue: 140,
  },
  {
    id: 'anthropology',
    slug: 'anthropology',
    label: 'Anthropology',
    icon: 'people-outline',
    searchQuery:
      'incategory:"Cultural anthropology|Rites of passage|Human evolution|Archaeological cultures|Death customs|Traditions"',
    hue: 160,
  },
  {
    id: 'mythology',
    slug: 'mythology',
    label: 'Mythology & Folklore',
    icon: 'flame-outline',
    searchQuery:
      'incategory:"Greek mythology|Norse gods|Greek legendary creatures|Dragons|Egyptian gods|Greek goddesses|Legendary creatures|Mythological hybrids"',
    hue: 180,
  },
  {
    id: 'urban-legends',
    slug: 'urban-legends',
    label: 'Urban Legends',
    icon: 'moon-outline',
    searchQuery:
      'incategory:"Urban legends|American urban legends|Cryptids|Creepypastas|Japanese urban legends|Legendary treasures|Ghosts|Hoaxes in the United States|Sea monsters|Hominid cryptids"',
    hue: 200,
  },
  {
    id: 'music',
    slug: 'music',
    label: 'Music',
    icon: 'musical-notes-outline',
    searchQuery:
      'articletopic:music hastemplate:"Good article"',
    hue: 220,
  },
  {
    id: 'sports',
    slug: 'sports',
    label: 'Sports',
    icon: 'football-outline',
    searchQuery:
      'articletopic:sports hastemplate:"Good article"',
    hue: 240,
  },
  {
    id: 'film-television',
    slug: 'film-television',
    label: 'Film & Television',
    icon: 'film-outline',
    searchQuery:
      'incategory:"Best Picture Academy Award winners|Film genres|Films in the public domain|Filmmaking|Cinematic techniques|Special effects|Film and video terminology|History of film|Animation techniques|Articles containing video clips" articletopic:films',
    hue: 260,
  },
  {
    id: 'science-fiction',
    slug: 'science-fiction',
    label: 'Science Fiction',
    icon: 'rocket-outline',
    searchQuery:
      'incategory:"Science fiction themes|Fiction about time travel|Cyberpunk|Fictional technology|Space opera|Hugo Award for Best Novel-winning works|Science fiction genres"',
    hue: 280,
  },
  {
    id: 'pop-culture',
    slug: 'pop-culture',
    label: 'Pop Culture',
    icon: 'sparkles-outline',
    searchQuery:
      'incategory:"Internet memes|Fads and trends|1980s fads and trends|1990s fads and trends|2010s fads and trends|1980s toys|1990s toys|Fashion accessories|Subcultures|Board games|Cosplay|Musical subcultures|Construction toys|Fan conventions|Home video game consoles"',
    hue: 300,
  },
  {
    id: 'food-drink',
    slug: 'food-drink',
    label: 'Food & Drink',
    icon: 'restaurant-outline',
    searchQuery:
      'articletopic:food-and-drink hastemplate:"Good article"',
    hue: 320,
  },
  {
    id: 'health-medicine',
    slug: 'health-medicine',
    label: 'Health & Medicine',
    icon: 'medkit-outline',
    searchQuery:
      'articletopic:medicine-and-health hastemplate:"Good article"',
    hue: 340,
  },
];
