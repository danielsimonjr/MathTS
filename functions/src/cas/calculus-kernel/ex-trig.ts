/**
 * Simplification with `sin^2 + cos^2 = 1` (#1619).
 *
 * @packageDocumentation
 */
import { exCancel, exExpand, exSimplify, exTransform } from './ex-calculus.js';
import {
  EX_ONE,
  EX_TWO,
  exAdd,
  exDiv,
  exFactors,
  exFn,
  exIs,
  exMul,
  exNeg,
  exPow,
  exSub,
  type Ex,
} from './ex.js';

/** `sin^2 + cos^2 = 1`, with `tan` as a quotient when that is shorter. */
export function trigSimplify(e: Ex): Ex {
  const quotient = exTransform(e, (n) =>
    n.k === 'fn' && n.name === 'tan' ? exDiv(exFn('sin', n.args[0]), exFn('cos', n.args[0])) : n
  );
  const forms = [e, pythagoras(e), pythagoras(exCancel(pythagoras(quotient)))];
  return forms.reduce((p, q) => (q.key.length < p.key.length ? q : p));
}

/** Replace `sin^2` or `cos^2` inside sums where that makes them shorter. */
export function pythagoras(e: Ex): Ex {
  return exTransform(e, (n) => {
    if (n.k !== 'add') return n;
    let best = exSimplify(n);
    for (const name of ['sin', 'cos']) {
      const other = name === 'sin' ? 'cos' : 'sin';
      const t = exExpand(
        exTransform(exExpand(n), (p) =>
          p.k === 'pow' && exIs(p.exp, 2) && p.base.k === 'fn' && p.base.name === name
            ? exSub(EX_ONE, exPow(exFn(other, p.base.args[0]), EX_TWO))
            : p
        )
      );
      if (t.key.length < best.key.length) best = t;
    }
    return best;
  });
}

/** A product as `rest * f(a) * g(b)` with `f`, `g` from sine and cosine. */
interface WavePair {
  readonly rest: Ex;
  readonly f: 'sin' | 'cos';
  readonly a: Ex;
  readonly g: 'sin' | 'cos';
  readonly b: Ex;
}

function wavePairs(t: Ex): WavePair[] {
  const out: WavePair[] = [];
  const fs = exFactors(t);
  const wave = (e: Ex): 'sin' | 'cos' | null =>
    e.k === 'fn' && (e.name === 'sin' || e.name === 'cos') ? e.name : null;
  fs.forEach((p, i) =>
    fs.forEach((q, j) => {
      const [f, g] = [wave(p), wave(q)];
      if (i === j || f === null || g === null || p.k !== 'fn' || q.k !== 'fn') return;
      if (f === 'cos' && g === 'sin') return;
      if (f === g && i > j) return;
      const rest = exMul(...fs.filter((_, k) => k !== i && k !== j));
      out.push({ rest, f, a: p.args[0], g, b: q.args[0] });
    })
  );
  return out;
}

/** `sin(a) cos(b) ± cos(a) sin(b)` and `cos(a) cos(b) ± sin(a) sin(b)` as one function. */
export function mergeAngles(e: Ex): Ex {
  return exTransform(e, (n) => {
    if (n.k !== 'add') return n;
    const terms = [...n.args];
    for (let i = 0; i < terms.length; i++) {
      for (let j = i + 1; j < terms.length; j++) {
        const m = mergePair(terms[i], terms[j]);
        if (m === null) continue;
        terms.splice(j, 1);
        terms[i] = m;
        j = i;
      }
    }
    return terms.length === n.args.length ? n : exAdd(...terms);
  });
}

function mergePair(s: Ex, t: Ex): Ex | null {
  for (const p of wavePairs(s)) {
    for (const q of wavePairs(t)) {
      const same = p.rest.key === q.rest.key;
      if (!same && exNeg(p.rest).key !== q.rest.key) continue;
      if (p.f !== p.g) {
        // sin(a) cos(b) ± sin(b) cos(a)
        if (q.f === q.g || p.a.key !== q.b.key || p.b.key !== q.a.key) continue;
        return exMul(p.rest, exFn('sin', same ? exAdd(p.a, p.b) : exSub(p.a, p.b)));
      }
      if (q.f !== q.g || p.f === q.f) continue;
      const matched =
        (p.a.key === q.a.key && p.b.key === q.b.key) ||
        (p.a.key === q.b.key && p.b.key === q.a.key);
      if (!matched) continue;
      const cosine = p.f === 'cos' ? p.rest : q.rest;
      return exMul(cosine, exFn('cos', same ? exSub(p.a, p.b) : exAdd(p.a, p.b)));
    }
  }
  return null;
}
