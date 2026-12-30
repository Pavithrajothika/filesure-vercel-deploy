# Architecture

## Overview

A static React app. There is no server code.

```
public/data/companies.csv
  → loadCompanies (fetch once)
  → parseCompanies (Papa Parse + normalise)
  → createSearchEngine (rank)
  → filterLogic (narrow)
  → React components (display)
```

## Loading and parsing

- `loadCompanies.js` fetches the CSV and caches the result. A failed load is not cached, so "Try again" works.
- `parseCompanies.js` checks that all seven columns exist, rejects an empty dataset, and builds one object per row.
- Missing or invalid capital becomes `null`, shown as "Not available". Invalid dates are shown the same way.
- A repeated CIN is skipped and recorded in `warnings`. A row without a CIN is kept with a row-number ID. The interface does not display warnings.

## Normalisation

Each record keeps its original text for display and a separate `search` copy for matching (`normalize.js`):

- accents and full-width characters are standardised
- names are lower-cased, punctuation and extra spaces removed, `&` becomes `and`
- `pvt` becomes `private` and `ltd` becomes `limited`
- CINs are upper-cased with spaces and symbols removed

Example: `Everline Foods Pvt. Ltd.` is matched as `everline foods private limited`.

## Search pipeline

`validation.js` first trims and caps input at 100 characters and classifies it as ok, empty, invalid or too short. An empty query lists every company. Words that only begin "private" or "limited" are reported as too generic.

Input that looks like a CIN (starts with L or U and a digit, or is an unbroken 6+ character code containing a digit) is matched against CINs only.

| Tier | Match | Example |
|---|---|---|
| 0 | Exact CIN | `U91543WB1991PTC100411` |
| 1 | Exact current name | `Manthan Logistics Pvt Ltd` |
| 2 | Exact previous name | `Harbourly Trading Pvt Ltd` |
| 3 | Partial current name | `quill agr` |
| 4 | Partial previous name | `harbourly trad` |
| 5 | Partial CIN (6+) | `tg1997` |
| 6 | Fuzzy current name | `manthen logistics` |
| 7 | Fuzzy previous name | `harbourlly tradng` |

Each example produces at least that tier; the same query can also return other tiers.

Each company appears once, at its best tier. Ties are ordered by fuzzy score, then fewer identifying words, then name, then CIN, so results are deterministic.

**Partial matching:** every typed word must start a word in the name (or, at 4+ letters, appear inside one). A 6+ character query also matches with spaces ignored, so `blue peak` finds `Bluepeak`.

### Fuzzy matching

There is **one** Fuse.js index, not one per name field. It holds the unique words from both current and previous names.

1. Fuse.js suggests real words for each typed word (4+ letters, threshold 0.3, length difference at most 2).
2. A separate check catches two swapped letters.
3. The current name is tested against those suggestions first (tier 6), then the previous name (tier 7).
4. All meaningful words must match. "Private" and "limited" are ignored, and generic words alone never make a match.

This avoids matching a company just because it shares a common word.

## Duplicates

The ID is the CIN, never the name. Same-named companies are all returned, and each card says how many share the name. In this dataset, 53 previous names equal another company's current name after normalisation; the current-name company ranks first.

## Filtering

`filterLogic.js` builds state and status options from the data. Both filters can be combined. They only remove results, so order and match labels are preserved. The count before filtering (`searchTotal`) lets the interface explain when filters hide matches.

## Components

| Component | Responsibility |
|---|---|
| `App` | Loading state, query and filter state, messages |
| `Header`, `Footer` | Branding and fictional-data notice |
| `SearchBar` | Input, clear button, Escape key |
| `FilterPanel` | State, status and Clear filters |
| `CompanyList` | Pages of 24 results |
| `CompanyCard` | One company and its match label |
| `CopyCin` | Copy to clipboard with feedback |
| `EmptyState` | No-result, invalid and error messages |

Formatting is in `format.js`; styles are in `styles.css`.

## Error handling and accessibility

- Network, HTTP, interrupted-download and wrong-file errors show a message with retry. There is no React error boundary.
- Clipboard failure tells the user to select the CIN manually.
- Labelled controls, visible focus, live status messages, sensible focus after clearing or "Show more", and controls at least 44 px tall.

## Testing

`npm test` runs 87 tests:

| File | Tests | Covers |
|---|---|---|
| `data.test.js` | 11 | CSV integrity, parsing, formatting, loader retry |
| `search.test.js` | 28 | Ranking, typos, previous names, CINs, bad input |
| `filters.test.js` | 32 | Each state and status, combinations, with search |
| `ui.test.jsx` | 5 | Retry, headings, missing names, focus, copy |
| `audit.test.js` | 11 | All eight tiers and audit regressions |

This is a description of what is tested, not a measured code-coverage percentage. There are no automated browser end-to-end or visual tests in the project. Browser layout and accessibility checks were run separately during development.

## Build and deployment

`npm run build` writes static files to `dist/`, including a copy of the CSV. Any static host can serve it; the planned host is Vercel (see README). Not yet deployed.

## Limitations and possible improvements

These are not implemented:

- a loading timeout and on-screen data warnings
- shareable search URLs
- security headers
- browser end-to-end tests and real-device testing
- a server-side search API for large or private datasets
