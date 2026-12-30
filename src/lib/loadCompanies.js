import { parseCompanies } from './parseCompanies.js';

let cache;

// Fetches and parses once. A failed attempt is not cached, so it can be retried.
export function loadCompanies() {
  cache ??= fetchCompanies().catch((error) => {
    cache = undefined;
    throw error;
  });
  return cache;
}

async function fetchCompanies() {
  let response;
  let text;
  try {
    response = await fetch(`${import.meta.env.BASE_URL}data/companies.csv`);
    if (response.ok) text = await response.text(); // the download itself can also fail
  } catch {
    throw new Error('Could not load company data. Check your connection and try again.');
  }
  if (!response.ok) throw new Error(`Could not load company data (HTTP ${response.status}).`);
  return parseCompanies(text);
}
