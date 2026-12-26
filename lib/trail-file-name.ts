// The share sheet shows the file name, so it has to read well. Kept free of imports so it can be
// checked on its own.
const MAX_LENGTH = 60;
const EXTENSION = '.jpg';

/** Letters of any alphabet, digits, spaces and hyphens; at most 60 characters with the extension. */
export function trailFileName(title: string): string {
  const clean = title
    .normalize('NFC')
    .replace(/\p{Pd}/gu, '-')
    .replace(/[^\p{L}\p{M}\p{N} -]/gu, '')
    .replace(/ +/g, ' ')
    .trim();
  const letters = [...clean];
  const limit = MAX_LENGTH - EXTENSION.length;
  if (letters.length <= limit) return clean + EXTENSION;
  // Cut after the last whole word that fits.
  const cut = letters.slice(0, limit + 1).join('');
  return (cut.includes(' ') ? cut.replace(/[ -]+[^ ]*$/, '') : letters.slice(0, limit).join('')) + EXTENSION;
}
