// Renders a loan repayment schedule grid: a table on wide screens, one card per
// row on phones (see .grid rules in style.css).
import { COLUMNS } from '../engine/schedule.js';
import { escapeHtml } from '../engine/format.js';

export function moneySigned(x) {
  const v = Math.abs(x).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${x < 0 ? '−' : ''}£${v}`;
}

const PLACEHOLDER = {
  int: 'interest calculation',
  rep: 'repayment calculation',
  cap: 'capital calculation',
  out: 'outstanding calculation',
};

function cellHtml(part, j, cellId, row, input, result, errors, locked) {
  const col = cellId.split('-')[1];
  const label = COLUMNS[col].label;
  const s = input?.[cellId] || {};
  const r = result?.cells?.[cellId];
  const err = errors?.[cellId] || {};
  const wCls = `${r ? r.wstat : ''}${err.work ? ' err' : ''}`;
  const rCls = `${r ? r.rstat : ''}${err.res ? ' err' : ''}`;
  const dis = locked ? 'disabled' : '';
  const aria = `${part.per} ${row.k} ${label}`;

  let h = `<td class="cell" data-label="${label}">
    <div class="sub">Working</div>
    <input type="text" class="w ${wCls}" autocomplete="off" spellcheck="false" id="g${j}-${cellId}-work"
      data-sched="${j}" data-cell="${cellId}" data-f="work" value="${escapeHtml(s.work)}"
      placeholder="${PLACEHOLDER[col]}" aria-label="${aria} working" ${dis}>`;
  if (r) {
    const txt = r.wstat === 'bad' ? `✗ working gives ${moneySigned(r.wval)}`
      : r.wstat === 'ft' ? '✓ working (follow-through)' : '✓ working';
    h += `<div class="res ${r.wstat}">${txt}</div>`;
  }
  h += `<div class="sub">Result</div>
    <input type="text" inputmode="decimal" class="r ${rCls}" autocomplete="off" id="g${j}-${cellId}-res"
      data-sched="${j}" data-cell="${cellId}" data-f="res" value="${escapeHtml(s.res)}"
      placeholder="£" aria-label="${aria} result" ${dis}>`;
  if (r) {
    const model = row[col];
    const txt = r.rstat === 'good' ? `✓ ${moneySigned(r.val)}`
      : r.rstat === 'ft' ? `✓ ${moneySigned(r.val)} (follow-through)`
      : `✗ you wrote ${moneySigned(r.val)}. Model: ${moneySigned(model)}`;
    h += `<div class="res ${r.rstat}">${txt}</div>`;
  }
  return h + '</td>';
}

export function gridHtml(part, j, input, result, errors, locked) {
  const given = (label, value) => `<td class="giv" data-label="${label}">${value}</td>`;
  let h = `<div class="gridwrap"><table class="grid"><thead><tr>
      <th>${escapeHtml(part.per)}</th><th>Repayment</th><th>Interest content</th><th>Capital content</th><th>Loan outstanding</th>
    </tr></thead><tbody>
    <tr><td class="k" data-label="${escapeHtml(part.per)}">0</td><td class="na"></td><td class="na"></td><td class="na"></td>
      ${given('Loan outstanding', moneySigned(part.loan))}</tr>`;
  for (const row of part.model) {
    const cell = (col) => cellHtml(part, j, `${row.k}-${col}`, row, input, result, errors, locked);
    h += `<tr><td class="k" data-label="${escapeHtml(part.per)}">${row.k}</td>
      ${row.final ? cell('rep') : given('Repayment', moneySigned(part.payment))}
      ${cell('int')}
      ${cell('cap')}
      ${row.final ? given('Loan outstanding', '£0.00') : cell('out')}</tr>`;
  }
  h += '</tbody></table></div>';
  h += `<p class="legend">Each cell has two marks: type the calculation in the Working box (for example
    <code>5000*(1.04^(1/12)-1)</code> or <code>220-16.37</code>) and the answer in the Result box.
    ${result ? 'Green: correct. Amber: correct from your own earlier value (follow-through). Red: not correct.' : ''}</p>`;
  return h;
}

export function scheduleSolutionHtml(part) {
  const f = Number((1 + part.annualPct / 100).toFixed(6));
  const rateTxt = part.perYear === 1 ? `${Number((part.annualPct / 100).toFixed(6))}` : `(${f}<sup>1/${part.perYear}</sup> − 1)`;
  return part.model.map((r) => `<p><b>${escapeHtml(part.per)} ${r.k}</b><br>
      Interest: ${moneySigned(r.prev)} × ${rateTxt} = <b>${moneySigned(r.int)}</b>
      ${r.final ? `<br>Final repayment: ${moneySigned(r.prev)} + ${moneySigned(r.int)} = <b>${moneySigned(r.rep)}</b>` : ''}
      <br>Capital: ${moneySigned(r.rep)} − ${moneySigned(r.int)} = <b>${moneySigned(r.cap)}</b>
      <br>Outstanding: ${moneySigned(r.prev)} − ${moneySigned(r.cap)} = <b>${moneySigned(r.out)}</b></p>`).join('');
}
