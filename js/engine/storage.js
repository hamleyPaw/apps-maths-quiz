// Progress is kept in this browser only (localStorage). Every call is wrapped,
// because storage can be full, blocked (private browsing) or cleared.

const PREFIX = 'apps-maths-quiz:';

export function load(key) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function remove(key) {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    /* nothing to do */
  }
}

// In-progress attempt for one quiz.
export const attemptKey = (quizId) => `attempt:${quizId}`;
// Finished attempts for one quiz, newest last.
export const historyKey = (quizId) => `history:${quizId}`;

// Adds a finished attempt, or replaces the entry with the same `id`
// (finishing again after going back to skipped questions).
export function addToHistory(quizId, entry, keep = 50) {
  const list = load(historyKey(quizId)) || [];
  const at = list.findIndex((h) => h.id === entry.id);
  if (at >= 0) list[at] = entry;
  else list.push(entry);
  save(historyKey(quizId), list.slice(-keep));
  return list;
}

export function bestScore(quizId) {
  const list = load(historyKey(quizId)) || [];
  let best = null;
  for (const h of list) {
    if (!h.outOf) continue;
    const pct = h.score / h.outOf;
    if (!best || pct > best.pct) best = { ...h, pct };
  }
  return best;
}
