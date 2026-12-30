// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const real = readFileSync('public/data/companies.csv', 'utf8');
const ok = (text) => ({ ok: true, text: async () => text });

async function open(fetch = async () => ok(real)) {
  vi.stubGlobal('fetch', vi.fn(fetch));
  const { default: App } = await import('../src/App.jsx');
  render(<App />);
}
const ready = () => screen.findByText('Browse 600 companies');
const type = (value) => fireEvent.change(screen.getByLabelText('Search companies'), { target: { value } });
const click = (name) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => vi.resetModules());
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('explains a network failure and recovers on retry', async () => {
  let calls = 0;
  await open(async () => { if (!calls++) throw new TypeError('Failed to fetch'); return ok(real); });
  expect((await screen.findByRole('alert')).textContent).toContain('Check your connection');
  click('Try again');
  expect(await ready()).toBeTruthy();
});

it('keeps the results heading a heading', async () => {
  await open();
  await ready();
  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Browse 600 companies');
  type('!!!');
  expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Enter English letters or numbers');
});

it('does not say nameless companies share a name', async () => {
  const header = real.split('\n')[0];
  await open(async () => ok(`${header}\nU1,,,,,,\nU2,,,,,,`));
  expect(await screen.findAllByText('Name not available')).toHaveLength(2);
  expect(screen.queryByText(/share this name/)).toBeNull();
});

it('keeps focus after clearing filters or a search', async () => {
  await open();
  await ready();
  fireEvent.change(screen.getByLabelText('State'), { target: { value: 'Delhi' } });
  click('Clear filters');
  expect(document.activeElement).toBe(screen.getByLabelText('State'));
  type('qwertyuiop');
  // The X in the search box has the same label; press the one in the empty state.
  fireEvent.click(screen.getAllByRole('button', { name: 'Clear search' }).at(-1));
  expect(document.activeElement).toBe(screen.getByLabelText('Search companies'));
  click('Show 24 more');
  expect(document.activeElement.tagName).toBe('LI');
});

it('copies the exact CIN and reports a failure', async () => {
  const writeText = vi.fn().mockResolvedValueOnce().mockRejectedValueOnce(new Error('denied'));
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  await open();
  await ready();
  type('U91543WB1991PTC100411');
  click('Copy CIN U91543WB1991PTC100411');
  expect(await screen.findByText('Copied')).toBeTruthy();
  expect(writeText).toHaveBeenCalledWith('U91543WB1991PTC100411');
  click('Copy CIN U91543WB1991PTC100411');
  expect(await screen.findByText(/Copy failed/)).toBeTruthy();
});
