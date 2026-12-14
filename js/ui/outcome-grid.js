// Renders a tree-diagram outcome table: Outcome | Working | Probability, one row
// per path. Uses the same .grid styles as the repayment schedule (a table on
// wide screens, one card per row on phones).
import { escapeHtml, short } from '../engine/format.js';

const show = (x) => short(x, 6);

function cellsHtml(row, j, input, result, errors, locked) {
  const s = input?.[row.id] || {};
  const r = result?.cells?.[row.id];
  const err = errors?.[row.id] || {};
  const dis = locked ? 'disabled' : '';
  const wCls = `${r ? r.wstat : ''}${err.work ? ' err' : ''}`;
  const rCls = `${r ? r.rstat : ''}${err.res ? ' err' : ''}`;

  let w = `<td class="cell" data-label="Working">
    <input type="text" class="w ${wCls}" autocomplete="off" spellcheck="false" id="g${j}-${row.id}-work"
      data-sched="${j}" data-cell="${row.id}" data-f="work" value="${escapeHtml(s.work)}"
      placeholder="multiply along the branches" aria-label="${row.code} working" ${dis}>`;
  if (r) w += `<div class="res ${r.wstat}">${r.wstat === 'good' ? '✓ working' : `✗ working gives ${show(r.wval)}`}</div>`;
  w += '</td>';

  let v = `<td class="cell" data-label="Probability">
    <input type="text" inputmode="decimal" class="r ${rCls}" autocomplete="off" id="g${j}-${row.id}-res"
      data-sched="${j}" data-cell="${row.id}" data-f="res" value="${escapeHtml(s.res)}"
      placeholder="0.___" aria-label="${row.code} probability" ${dis}>`;
  if (r) {
    v += `<div class="res ${r.rstat}">${r.rstat === 'good' ? `✓ ${show(r.val)}` : `✗ you wrote ${show(r.val)}. Model: ${show(row.value)}`}</div>`;
  }
  return w + v + '</td>';
}

export function outcomeGridHtml(part, j, input, result, errors, locked) {
  let h = `<div class="gridwrap"><table class="grid outcomes"><thead><tr>
      <th>Outcome</th><th>Working</th><th>Probability</th>
    </tr></thead><tbody>`;
  for (const row of part.rows) {
    h += `<tr><td class="k" data-label="Outcome">${escapeHtml(row.code)}
        <span class="outcome-names">${escapeHtml(row.names.join(', '))}</span></td>
      ${cellsHtml(row, j, input, result, errors, locked)}</tr>`;
  }
  h += '</tbody></table></div>';
  if (result?.cells) {
    const ok = Math.abs(result.total - 1) < 0.0005;
    const allRight = result.status === 'correct';
    const note = !ok ? 'They should add up to 1, so at least one row is wrong.'
      : allRight ? 'Good: the outcomes of a tree diagram always add up to 1.'
      : 'Adding up to 1 is a useful check, but it does not prove each row is right: compare with the model table.';
    h += `<p class="legend">Your probabilities add up to <b>${show(result.total)}</b>. ${note}</p>`;
  } else {
    h += `<p class="legend">For each outcome, type the multiplication along its branches in the Working box
      (for example <code>0.7*0.35</code>) and the answer in the Probability box. Each row's
      ${part.marksPerRow === 1 ? 'working and probability together earn 1 mark' : 'working and probability earn a mark each'}.
      Check: the probabilities should add up to 1.</p>`;
  }
  return h;
}

export function outcomeSolutionHtml(part) {
  const lines = part.rows.map((r) =>
    `<tr><td><b>${escapeHtml(r.code)}</b></td><td>${r.factors.map(show).join(' × ')}</td><td><b>${show(r.value)}</b></td></tr>`).join('');
  return `<table class="model-table"><thead><tr><th>Outcome</th><th>Working</th><th>Probability</th></tr></thead>
    <tbody>${lines}</tbody></table>
    <p>Total: ${part.rows.map((r) => show(r.value)).join(' + ')} = 1</p>`;
}
