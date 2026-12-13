// Every quiz in the app. To add one: create its file, import it here, add it to QUIZZES.
import rateConversion from './finance/rate-conversion.js';

export const AREAS = ['Finance', 'Statistics', 'Modelling', 'Planning'];

export const QUIZZES = [rateConversion];

export function findQuiz(id) {
  return QUIZZES.find((q) => q.id === id) || null;
}
