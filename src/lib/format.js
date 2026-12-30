export const NOT_AVAILABLE = 'Not available';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const exact = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

// Returns a whole number of rupees, or null if missing or invalid (never 0 by default).
export function parseCapital(value) {
  const text = String(value ?? '').trim();
  if (!/^\d+$/.test(text)) return null;
  const number = Number(text);
  return Number.isSafeInteger(number) ? number : null;
}

export function formatCapitalExact(amount) {
  return amount == null ? NOT_AVAILABLE : `₹${exact.format(amount)}`;
}

export function formatCapitalCompact(amount) {
  if (amount == null) return NOT_AVAILABLE;
  // 99,99,500 and above would round to "100 L", so show it in crore.
  if (amount >= 9_999_500) return `₹${compact.format(amount / 1e7)} Cr`;
  if (amount >= 1e5) return `₹${compact.format(amount / 1e5)} L`;
  return `₹${exact.format(amount)}`;
}

// Parses YYYY-MM-DD by hand so the user's time zone can never shift the day.
export function formatDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? '').trim());
  if (!match) return NOT_AVAILABLE;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return NOT_AVAILABLE;
  return `${day} ${MONTHS[month - 1]} ${year}`;
}
