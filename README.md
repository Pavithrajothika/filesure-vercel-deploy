# FileSure – Intelligent Company Search

A browser-based search over 600 fictional Indian companies, built for the FileSure AI Builder Internship assessment. It is not yet deployed.

## Problem and objectives

People often know a company by a partial, misspelled or old name, and many companies share a name. The app aims to:

- find the right company from a name, previous name or CIN
- rank results in a predictable, explainable order
- keep similar companies distinguishable by CIN
- work on desktop and mobile

## Features

- Search by current name, previous name, partial name, misspelled name, full CIN or part of a CIN (6+ characters)
- "Pvt Ltd" and "Private Limited" are treated as the same
- Labels showing why each result matched, including previous-name matches
- State and company-status filters, with Clear filters
- Cards with CIN (and copy button), status, state, incorporation date and paid-up capital (₹2.33 Cr, with the exact amount)
- 24 results at a time with "Show more"
- Messages for empty, short, symbol-only, too-generic, no-match and load-failure cases

## Technology stack

| Technology | Why it was chosen |
|---|---|
| React | Reusable components and state-driven updates |
| Vite | Fast local server and simple static build |
| JavaScript | Keeps the code easy to follow and change |
| Fuse.js | Fuzzy matching for spelling mistakes |
| Papa Parse | Reliable CSV parsing |
| Lucide React | Small, consistent icons |
| Plain CSS | No styling framework needed for one screen |
| Vitest, Testing Library, jsdom | Logic and interface tests |

There is no backend or database: 600 records can be searched in the browser.

## Dataset

`public/data/companies.csv` has 600 records.

| Column | Meaning |
|---|---|
| `company_number` | CIN, the unique identifier |
| `name` | Current company name |
| `old_name` | Previous name (90 records have one) |
| `state` | Registered state (10 values) |
| `incorporated` | Date as `YYYY-MM-DD` |
| `status` | Active, Amalgamated, Strike Off or Under Liquidation |
| `paid_up_capital_inr` | Whole rupees |

The whole file is publicly downloadable once deployed. Do not replace it with private data.

## Run locally (Windows PowerShell)

Install Node.js 24 (24.15 or later). Versions 22.22.2+ and 26+ are also allowed by `package.json`.

Unzip the project, open PowerShell in the folder that contains `FileSure`, then run:

```powershell
cd FileSure
node -v
npm ci
npm run dev
```

Open the address Vite prints (normally http://localhost:5173). Press `Ctrl+C` to stop.

If PowerShell says that running scripts is disabled, use `npm.cmd` in place of `npm`, for example `npm.cmd ci`.

## Test and build

```powershell
npm test
npm run build
npm run preview
```

`npm run preview` serves the production build (normally http://localhost:4173).

## How it works

**Search.** Text is normalised, then each company is given its best match tier: exact CIN, exact current name, exact previous name, partial current, partial previous, partial CIN, fuzzy current, fuzzy previous.

**Fuzzy matching.** Fuse.js corrects each typed word against the words found in company names. Every meaningful word must then match.

**Filters.** They narrow the ranked results without reordering them.

**Duplicates.** Companies with the same name stay separate because each is identified by CIN. A repeated CIN would be skipped.

See [ARCHITECTURE.md](ARCHITECTURE.md) for details.

## Screenshots

_To be added:_

1. Desktop home page
2. Previous-name search
3. Filtered results
4. Mobile view

## Deploy to Vercel

These steps have not yet been carried out for this project.

1. Create an empty GitHub repository, then run (replace the placeholder):

```powershell
git init
git add .
git commit -m "FileSure company search"
git branch -M main
git remote add origin <your-repository-url>
git push -u origin main
```

2. In Vercel, choose **Add New Project** and import the repository.
3. Confirm: Framework **Vite**, Build Command `npm run build`, Output Directory `dist`. No environment variables are needed.
4. Set the Node.js version to 24.x, deploy, then test search, filters and Copy CIN on the live page.

## Known limitations and trade-offs

- Client-side search is simple but would not suit very large or private datasets.
- Only English letters and numbers are searchable.
- Words under 4 letters are not spell-corrected, except swapped letters. Badly misspelled words may not match.
- A wrong full CIN returns nothing instead of a guess. A CIN fragment with spaces is treated as a name.
- Search text is capped at 100 characters.
- CSV loading has no timeout. Skipped duplicate rows are not reported on screen.
- Copy CIN needs HTTPS or localhost.
- Dropdown borders are faint.
- Not tested on real phones, Safari, Firefox or screen readers.
- No custom security headers are configured.

## AI tools and development workflow

Claude (Anthropic) was used to analyse the dataset, propose the architecture, write the code, tests and documentation, and run checks. Work proceeded in phases (analysis, data loading, search, filters, interface, edge cases, audit, documentation), with a review and approval before each next phase.
