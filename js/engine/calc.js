// A small, safe calculator for typed working such as "5000*(1.04^(1/12)-1)".
// Numbers, + − × ÷ * / ^ and brackets only; never uses eval.

export function evaluate(src) {
  const s = String(src ?? '')
    .replace(/[£,\s]/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/[−–]/g, '-');
  if (!s) throw new Error('empty');
  let p = 0;
  const peek = () => s.charAt(p);
  const num = () => {
    const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(p));
    if (!m) throw new Error('number expected');
    p += m[0].length;
    return parseFloat(m[0]);
  };
  const atom = () => {
    if (peek() === '(') {
      p++;
      const v = expr();
      if (peek() !== ')') throw new Error('missing )');
      p++;
      return v;
    }
    return num();
  };
  const power = () => {
    const b = atom();
    if (peek() === '^') {
      p++;
      return b ** unary();
    }
    return b;
  };
  const unary = () => {
    if (peek() === '-') { p++; return -unary(); }
    if (peek() === '+') { p++; return unary(); }
    return power();
  };
  const term = () => {
    let v = unary();
    while (peek() === '*' || peek() === '/') {
      const op = s.charAt(p++);
      const w = unary();
      v = op === '*' ? v * w : v / w;
    }
    return v;
  };
  function expr() {
    let v = term();
    while (peek() === '+' || peek() === '-') {
      const op = s.charAt(p++);
      const w = term();
      v = op === '+' ? v + w : v - w;
    }
    return v;
  }
  const v = expr();
  if (p !== s.length || !Number.isFinite(v)) throw new Error('could not read');
  return v;
}

export function tryEvaluate(src) {
  try {
    return evaluate(src);
  } catch {
    return null;
  }
}

// True if the text is a calculation rather than just a number (a leading minus doesn't count).
export function hasOperator(src) {
  const t = String(src ?? '').replace(/^\s*[-−]/, '');
  return /[+\-−*/×÷^]/.test(t);
}
