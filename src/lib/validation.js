import { normalizeCin, normalizeText } from './normalize.js';

export const MIN_QUERY_LENGTH = 2;
export const MAX_QUERY_LENGTH = 100;

// status: 'ok' | 'empty' | 'invalid' (no letters or digits) | 'too-short'
export function validateQuery(input) {
  const raw = typeof input === 'string' ? input : '';
  const truncated = raw.trim().length > MAX_QUERY_LENGTH;
  const trimmed = raw.trim().slice(0, MAX_QUERY_LENGTH);
  const text = normalizeText(trimmed);
  const cin = normalizeCin(trimmed);
  const base = { text, cin, truncated };

  if (!trimmed) return { ...base, status: 'empty' };
  if (!text) return { ...base, status: 'invalid' };
  if (text.replaceAll(' ', '').length < MIN_QUERY_LENGTH) return { ...base, status: 'too-short' };
  return { ...base, status: 'ok' };
}
