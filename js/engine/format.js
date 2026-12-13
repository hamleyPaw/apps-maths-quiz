// Number formatting for question text and worked solutions.

export function money(x, dp = 2) {
  return '£' + Number(x).toLocaleString('en-GB', {
    minimumFractionDigits: dp,
    maximumFractionDigits: dp,
  });
}

// Plain number with thousands separators, trailing zeros kept to `dp` places.
export function num(x, dp = 2) {
  return Number(x).toLocaleString('en-GB', {
    minimumFractionDigits: dp,
    maximumFractionDigits: dp,
  });
}

// Trims needless trailing zeros: 3.50 -> "3.5", 4.00 -> "4".
export function short(x, maxDp = 4) {
  return String(Number(Number(x).toFixed(maxDp)));
}

export function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
