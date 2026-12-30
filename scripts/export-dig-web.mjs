// Writes the paths of every Dig start card to docs/d/data, for the playable page in docs/d.
// Only reads the database, with the public key the app uses. Run it again when doors change:
//   node --env-file=.env scripts/export-dig-web.mjs
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const OUT = new URL('../docs/d/data/', import.meta.url);
const MAX_DEPTH = 3;
// The page shows six lines of an article.
const EXTRACT_LENGTH = 500;
// Some public domain files have a whole description as their author. Other licences keep it all.
const FREE_AUTHOR_LENGTH = 80;
// Wikimedia serves thumbnails in fixed widths; the small round and seven-sided pictures need less.
const SMALL_WIDTH = 330;

const { EXPO_PUBLIC_SUPABASE_URL: base, EXPO_PUBLIC_SUPABASE_ANON_KEY: key } = process.env;
if (!base || !key) throw new Error('Run with --env-file=.env');

async function read(table, query) {
  const rows = [];
  for (let offset = 0; ; offset += 1000) {
    const url = `${base}/rest/v1/${table}?lang=eq.en&${query}&limit=1000&offset=${offset}`;
    const response = await fetch(url, { headers: { apikey: key } });
    if (!response.ok) throw new Error(`${table}: ${response.status} ${await response.text()}`);
    const page = await response.json();
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

async function readByIds(table, column, select, ids) {
  const rows = new Map();
  for (let i = 0; i < ids.length; i += 200) {
    const page = await read(table, `select=${select}&${column}=in.(${ids.slice(i, i + 200)})&order=${column}`);
    for (const row of page) rows.set(row[column], row);
  }
  return rows;
}

function shorten(text, length) {
  if (text.length <= length) return text;
  return `${text.slice(0, length).replace(/\s+\S*$/, '')}…`;
}

// Same rule as the app's shared picture: a free licence, known details, and still the same file.
function pictureOf(article, photo) {
  if (!article.thumbnail_url || !photo?.is_shareable) return {};
  const url = new URL(article.thumbnail_url);
  if (!decodeURIComponent(url.pathname).split('/').includes(photo.file_name.replaceAll(' ', '_'))) return {};
  url.search = '';
  const image = url.href;
  const small = image.replace(/\/(\d+)px-/, (all, width) => (width > SMALL_WIDTH ? `/${SMALL_WIDTH}px-` : all));
  return {
    image,
    ...(small !== image && { small }),
    photo: {
      page: photo.file_page_url,
      ...(photo.author && { author: photo.needs_credit ? photo.author : shorten(photo.author, FREE_AUTHOR_LENGTH) }),
      license: photo.license,
      ...(photo.license_url && { licenseUrl: photo.license_url }),
    },
  };
}

const starts = (await read('dig_starts', 'select=article_pageid&order=article_pageid')).map((r) => r.article_pageid);
const doors = new Map();
for (const row of await read('dig_doors', 'select=article_pageid,door_pageid,hook&order=article_pageid,position')) {
  doors.set(row.article_pageid, [...(doors.get(row.article_pageid) ?? []), { to: row.door_pageid, hook: row.hook }]);
}

// Per start card: the articles down to the last level, and the doors of all but that level.
const trees = starts.map((start) => {
  const articles = new Set([start]);
  const open = new Set();
  let level = [start];
  for (let depth = 0; depth < MAX_DEPTH; depth++) {
    const next = [];
    for (const id of level) {
      if (!doors.has(id) || open.has(id)) continue;
      open.add(id);
      next.push(...doors.get(id).map((door) => door.to));
    }
    next.forEach((id) => articles.add(id));
    level = next;
  }
  return { start, articles: [...articles], open: [...open] };
});

const ids = [...new Set(trees.flatMap((tree) => tree.articles))];
const articles = await readByIds(
  'articles_cache',
  'wikipedia_pageid',
  'wikipedia_pageid,title,extract,thumbnail_url,source_url',
  ids,
);
const photos = await readByIds(
  'dig_photos',
  'article_pageid',
  'article_pageid,file_name,file_page_url,author,license,license_url,is_shareable,needs_credit',
  ids,
);

// Everything is read by now, so a failed read leaves the old files in place.
const files = trees.map(({ start, articles: inTree, open }) => {
  const broken = open.filter((id) => doors.get(id).length !== 3);
  const missing = inTree.filter((id) => !articles.has(id));
  if (!open.includes(start) || broken.length || missing.length) {
    throw new Error(`Card ${start}: articles without three doors ${broken}, missing articles ${missing}`);
  }
  return {
    start,
    articles: Object.fromEntries(
      inTree.map((id) => {
        const row = articles.get(id);
        const { title, source_url: url } = row;
        return [id, { title, extract: shorten(row.extract, EXTRACT_LENGTH), url, ...pictureOf(row, photos.get(id)) }];
      }),
    ),
    doors: Object.fromEntries(open.map((id) => [id, doors.get(id)])),
  };
});

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const file of files) writeFileSync(new URL(`${file.start}.json`, OUT), JSON.stringify(file));
writeFileSync(new URL('starts.json', OUT), JSON.stringify(starts));

const hidden = ids.filter((id) => !pictureOf(articles.get(id), photos.get(id)).image);
console.log(`${files.length} cards, ${ids.length} articles, ${hidden.length} without a picture:`);
console.log(hidden.map((id) => articles.get(id).title).join(', '));
