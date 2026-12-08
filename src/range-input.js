// Grouping is optional but, when present, must be correct: "2,5" is not 25.
// Return decimal strings: never round a large endpoint using a JS Number.
export function wholeNumber(raw) {
  const s = raw.trim().replace(/^−/, '-');
  if (!/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)$/.test(s)) return null;
  const plain = s.replace(/[, \u00a0\u202f]/g, '');
  if (plain.replace(/^[+-]/, '').length > 1024) return null;
  return String(BigInt(plain));
}
export function formatBound(n) { return BigInt(n).toLocaleString('en-US'); }
export function rangeLabel(lo, hi) {
  return lo === hi ? 'Exactly ' + formatBound(lo) : formatBound(lo) + ' to ' + formatBound(hi);
}
