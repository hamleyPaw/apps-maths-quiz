// Shared finance calculations, using the textbook's method: an effective annual
// rate r becomes a period rate with (1 + r)^(1/m) − 1. Rates here are decimals
// (0.045 for 4.5%).

// Value after n periods at rate i per period.
export const compound = (P, i, n) => P * (1 + i) ** n;

// Converts a rate for one period to a rate for another: k = new length ÷ old length.
export const convertRate = (i, k) => (1 + i) ** k - 1;

// Level payment for a loan P over n payments at rate i per payment period.
export const payment = (P, i, n) => (P * i) / (1 - (1 + i) ** -n);

// Largest loan that a payment A over n periods at rate i will repay.
export const presentValue = (A, i, n) => (A * (1 - (1 + i) ** -n)) / i;

export const toPence = (x) => Math.round((x + Math.sign(x) * 1e-9) * 100) / 100;
export const roundUpToPenny = (x) => Math.ceil(x * 100 - 1e-7) / 100;

// Final payment when n − 1 level payments of L are made and the last payment
// clears the loan. Interest is rounded to the penny each period, as in a
// repayment schedule.
export function finalPayment(P, i, n, L) {
  let balance = P;
  for (let k = 1; k < n; k++) {
    balance = toPence(balance + toPence(balance * i) - L);
  }
  return toPence(balance + toPence(balance * i));
}
