// Normalised copies are for matching only. Display always uses the original text.
const SYNONYMS = { pvt: 'private', ltd: 'limited' };

export function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .map((word) => (Object.hasOwn(SYNONYMS, word) ? SYNONYMS[word] : word))
    .join(' ');
}

export function normalizeCin(value) {
  return String(value ?? '').normalize('NFKD').toUpperCase().replace(/[^A-Z0-9]/g, '');
}
