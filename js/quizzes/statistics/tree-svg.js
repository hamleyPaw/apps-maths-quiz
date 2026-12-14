// Draws a two-stage probability tree diagram as inline SVG, in the textbook
// layout: event headings along the top, branch probabilities on the branches,
// and unknown values shown as boxed letters (A, B, C ...).
//
//   treeSvg({
//     headers: ['Round 1', 'Round 2'],
//     first: [['W', '0.22'], ['L', 'B']],          // [outcome, branch label]
//     second: [['W', 'C'], ['L', 'D']],            // used after both first outcomes
//     // or second: [[['W','C'],['L','D']], [['W','C'],['L','D']]] for different branches
//   })
//
// A label that is a single capital letter is drawn in a box. Colours use
// currentColor so the diagram follows the light and dark themes.
import { escapeHtml } from '../../engine/format.js';

const isBox = (label) => /^[A-H]$/.test(label);

function label(x, y, text) {
  const t = escapeHtml(text);
  if (!isBox(text)) {
    return `<text x="${x}" y="${y}" text-anchor="middle">${t}</text>`;
  }
  return `<rect x="${x - 9}" y="${y - 14}" width="18" height="19" rx="2" fill="none" stroke="currentColor" stroke-width="1.2"/>
    <text x="${x}" y="${y}" text-anchor="middle" font-weight="600">${t}</text>`;
}

function branch(x1, y1, x2, y2, text) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const ly = y2 < y1 ? my - 9 : my + 21;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" stroke-width="1.3"/>
    ${label(mx - 6, ly, text)}`;
}

export function treeSvg({ headers, first, second }) {
  const seconds = Array.isArray(second[0][0]) ? second : [second, second];
  const root = { x: 14, y: 135 };
  const mids = [{ x: 175, y: 75 }, { x: 175, y: 195 }];
  const leafY = [[38, 112], [158, 232]];
  const leafX = 345;

  let body = '';
  first.forEach(([outcome, p], i) => {
    const m = mids[i];
    body += branch(root.x, root.y, m.x - 12, m.y, p);
    body += label(m.x, m.y + 5, outcome);
    seconds[i].forEach(([leaf, q], k) => {
      const y = leafY[i][k];
      body += branch(m.x + 12, m.y, leafX - 12, y, q);
      body += label(leafX, y + 5, leaf);
    });
  });

  const heads = headers
    ? `<text x="175" y="16" text-anchor="middle" font-weight="600">${escapeHtml(headers[0])}</text>
       <text x="345" y="16" text-anchor="middle" font-weight="600">${escapeHtml(headers[1])}</text>`
    : '';

  return `<svg class="tree-diagram" viewBox="0 0 380 250" role="img"
      aria-label="Tree diagram" font-size="14" fill="currentColor"
      font-family="system-ui, sans-serif">${heads}${body}</svg>`;
}
