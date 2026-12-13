// Every quiz in the app, in the order they appear on the home page.
// To add one: create its file, import it here, add it to QUIZZES.
import compoundInterest from './finance/compound-interest.js';
import rateConversion from './finance/rate-conversion.js';
import loanInterestPeriods from './finance/loan-interest-periods.js';

export const AREAS = ['Finance', 'Statistics', 'Modelling', 'Planning'];

export const QUIZZES = [compoundInterest, rateConversion, loanInterestPeriods];

export function findQuiz(id) {
  return QUIZZES.find((q) => q.id === id) || null;
}
