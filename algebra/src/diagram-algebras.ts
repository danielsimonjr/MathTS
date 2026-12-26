import {
  addLaurent,
  divideLaurentExact,
  laurent,
  multiplyLaurent,
  quantumInteger,
  quantumFactorial,
  type LaurentPolynomial as Poly,
} from './laurent.js';

/** A coefficient in q and the corresponding diagram or permutation. */
export interface AlgebraTerm {
  readonly basis: readonly number[];
  readonly coefficient: Poly;
}

/** Sparse diagram expansion with a common denominator in Q[q,q^-1]. */
export interface TemperleyLiebElement {
  readonly strands: number;
  readonly terms: readonly AlgebraTerm[];
  readonly denominator: Poly;
}

/** Sparse standard basis expansion of a type A Hecke element. */
export interface HeckeElement {
  readonly strands: number;
  readonly terms: readonly AlgebraTerm[];
}

const one = quantumInteger(1);
const delta = quantumInteger(2);
const minus = laurent(['q'], [[[0], -1n]]);
const change = laurent(
  ['q'],
  [
    [[1], 1n],
    [[-1], -1n],
  ]
);
const inverseChange = multiplyLaurent(change, minus);

function checkStrands(n: number, limit: number): void {
  if (!Number.isInteger(n) || n < 0 || n > limit)
    throw new RangeError(`Expected 0 to ${limit} strands`);
}

function indices(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i);
}

function checkWord(n: number, word: readonly number[], signed: boolean): void {
  if (word.length > 128) throw new RangeError('Word exceeds 128 letters');
  for (const x of word) {
    if (!Number.isInteger(x) || x === 0 || Math.abs(x) >= n || (!signed && x < 0))
      throw new RangeError('Invalid generator index');
  }
}

/** Combine coefficients after each product so later steps see the sparse support. */
function collect(terms: Iterable<AlgebraTerm>): AlgebraTerm[] {
  const result = new Map<string, AlgebraTerm>();
  for (const { basis, coefficient } of terms) {
    const key = basis.join(',');
    const prior = result.get(key);
    const value = prior ? addLaurent(prior.coefficient, coefficient) : coefficient;
    if (value.terms.length) result.set(key, { basis, coefficient: value });
    else result.delete(key);
  }
  return [...result.values()].sort((a, b) => {
    for (let i = 0; i < a.basis.length; i++)
      if (a.basis[i] !== b.basis[i]) return a.basis[i] - b.basis[i];
    return 0;
  });
}

/** Noncrossing pairings in rectangle order, top and bottom both indexed left to right. */
export function temperleyLiebBasis(strands: number): number[][] {
  checkStrands(strands, 7);
  const boundary = [...indices(strands), ...indices(strands).map((i) => 2 * strands - 1 - i)];
  const result: number[][] = [];
  const diagram = Array<number>(2 * strands);
  function enumerate(todo: number[][]): void {
    if (!todo.length) {
      result.push(diagram.slice());
      return;
    }
    const [interval, ...remaining] = todo;
    const first = interval[0];
    for (let i = 1; i < interval.length; i += 2) {
      const partner = interval[i];
      diagram[first] = partner;
      diagram[partner] = first;
      enumerate(
        [interval.slice(1, i), interval.slice(i + 1), ...remaining].filter((part) => part.length)
      );
    }
  }
  enumerate(strands ? [boundary] : []);
  return result;
}

function checkPoly(poly: Poly): void {
  if (poly.variables.length !== 1 || poly.variables[0] !== 'q')
    throw new RangeError('Expected a polynomial in q');
}

function validateTL(element: TemperleyLiebElement): void {
  const n = element.strands;
  checkStrands(n, 7);
  checkPoly(element.denominator);
  if (!element.denominator.terms.length) throw new RangeError('Zero common denominator');
  for (const { basis, coefficient } of element.terms) {
    checkPoly(coefficient);
    if (basis.length !== 2 * n) throw new RangeError('Invalid diagram size');
    const stack: number[] = [];
    for (let j = 0; j < 2 * n; j++) {
      const i = j < n ? j : 3 * n - j - 1;
      const other = basis[i];
      if (!Number.isInteger(other) || other === i || basis[other] !== i)
        throw new RangeError('Expected a pairing');
      const position = other < n ? other : 3 * n - other - 1;
      if (j < position) stack.push(other);
      else if (stack.pop() !== i) throw new RangeError('Crossing diagram');
    }
  }
}

/** Stack the first diagram over the second. Components without exposed endpoints are loops. */
function stackDiagrams(n: number, a: readonly number[], b: readonly number[]) {
  const parent = indices(3 * n);
  function find(i: number): number {
    while (parent[i] !== i) i = parent[i];
    return i;
  }
  for (let i = 0; i < 2 * n; i++) {
    parent[find(i)] = find(a[i]);
    parent[find(n + i)] = find(n + b[i]);
  }
  const components = new Set(parent.map(find));
  const ends = new Map<number, number>();
  const basis = Array<number>(2 * n);
  for (let i = 0; i < 2 * n; i++) {
    const root = find(i < n ? i : i + n);
    components.delete(root);
    const left = ends.get(root);
    if (left === undefined) ends.set(root, i);
    else {
      basis[i] = left;
      basis[left] = i;
    }
  }
  return { basis, loops: components.size };
}

/** Multiply two diagram expansions using the loop value q + q^(-1). */
export function multiplyTemperleyLieb(
  a: TemperleyLiebElement,
  b: TemperleyLiebElement
): TemperleyLiebElement {
  if (a.strands !== b.strands) throw new RangeError('Strand counts differ');
  validateTL(a);
  validateTL(b);
  if (a.terms.length * b.terms.length > 10000)
    throw new RangeError('Diagram product exceeds 10000 pairs');
  function* products() {
    for (const x of a.terms)
      for (const y of b.terms) {
        const { basis, loops } = stackDiagrams(a.strands, x.basis, y.basis);
        let coefficient = multiplyLaurent(x.coefficient, y.coefficient);
        for (let k = 0; k < loops; k++) coefficient = multiplyLaurent(coefficient, delta);
        yield { basis, coefficient };
      }
  }
  return {
    strands: a.strands,
    terms: collect(products()),
    denominator: multiplyLaurent(a.denominator, b.denominator),
  };
}

function through(n: number): number[] {
  return [...indices(n).map((i) => n + i), ...indices(n)];
}

/** Evaluate a word in one-based cup-cap generators e_i. The empty word is the identity. */
export function temperleyLieb(strands: number, word: readonly number[] = []): TemperleyLiebElement {
  checkStrands(strands, 7);
  checkWord(strands, word, false);
  function single(basis: number[]): TemperleyLiebElement {
    return { strands, denominator: one, terms: [{ basis, coefficient: one }] };
  }
  let out = single(through(strands));
  for (const g of word) {
    const basis = through(strands);
    for (const j of [g, g + strands]) {
      basis[j - 1] = j;
      basis[j] = j - 1;
    }
    out = multiplyTemperleyLieb(out, single(basis));
  }
  return out;
}

/**
 * Jones–Wenzl projector f_n in the positive loop convention.
 * Store F_n = [n]! f_n. Wenzl's recursion gives
 * F_n = [n] F_(n-1) - F_(n-1) e_(n-1) F_(n-1) / [n-2]!,
 * with the (n-1)-strand diagram extended by a rightmost through strand.
 */
export function jonesWenzl(strands: number): TemperleyLiebElement {
  checkStrands(strands, 5);
  let out = temperleyLieb(Math.min(strands, 1));
  for (let n = 2; n <= strands; n++) {
    const extended = out.terms.map(({ basis, coefficient }) => {
      const d = through(n);
      const shift = (i: number) => (i < n - 1 ? i : i + 1);
      basis.forEach((other, i) => {
        d[shift(i)] = shift(other);
      });
      return { basis: d, coefficient };
    });
    const f = { strands: n, terms: extended, denominator: one };
    const fe = multiplyTemperleyLieb(f, temperleyLieb(n, [n - 1]));
    const correction = multiplyTemperleyLieb(fe, f);
    const scale = quantumInteger(n);
    const divisor = quantumFactorial(n - 2);
    const terms = collect([
      ...extended.map(({ basis, coefficient }) => ({
        basis,
        coefficient: multiplyLaurent(scale, coefficient),
      })),
      ...correction.terms.map(({ basis, coefficient }) => ({
        basis,
        coefficient: multiplyLaurent(minus, divideLaurentExact(coefficient, divisor, 'Z')),
      })),
    ]);
    out = { strands: n, terms, denominator: quantumFactorial(n) };
  }
  return out;
}

/** Standard basis of H_n indexed by permutations of 1,...,n in one-line notation. */
export function heckeBasis(strands: number): number[][] {
  checkStrands(strands, 6);
  let basis: number[][] = [[]];
  for (let i = 1; i <= strands; i++) {
    basis = basis.flatMap((row) => indices(i).map((k) => [...row.slice(0, k), i, ...row.slice(k)]));
  }
  return basis;
}

function validateHecke(h: HeckeElement): void {
  checkStrands(h.strands, 6);
  for (const { basis, coefficient } of h.terms) {
    checkPoly(coefficient);
    if (
      basis.length !== h.strands ||
      new Set(basis).size !== h.strands ||
      basis.some((i) => !Number.isInteger(i) || i < 1 || i > h.strands)
    )
      throw new RangeError('Expected a permutation of the strands');
  }
}

/** Right multiplication by T_i or T_i^-1 using the length test for ws_i. */
function applyWord(
  terms: readonly AlgebraTerm[],
  word: readonly number[],
  budget: { left: number }
): readonly AlgebraTerm[] {
  let out = terms;
  for (const letter of word) {
    const i = Math.abs(letter) - 1;
    const next: AlgebraTerm[] = [];
    for (const term of out) {
      if (--budget.left < 0) throw new RangeError('Hecke transition limit exceeded');
      const basis = term.basis.slice();
      const descent = basis[i] > basis[i + 1];
      [basis[i], basis[i + 1]] = [basis[i + 1], basis[i]];
      next.push({ basis, coefficient: term.coefficient });
      if (descent === letter > 0)
        next.push({
          basis: term.basis,
          coefficient: multiplyLaurent(term.coefficient, descent ? change : inverseChange),
        });
    }
    out = collect(next);
  }
  return out;
}

/** Evaluate a signed word with (T_i - q)(T_i + q^-1) = 0. Negative letters denote inverses. */
export function hecke(strands: number, word: readonly number[] = []): HeckeElement {
  checkStrands(strands, 6);
  checkWord(strands, word, true);
  const identity = { basis: indices(strands).map((i) => i + 1), coefficient: one };
  return { strands, terms: applyWord([identity], word, { left: 50000 }) };
}

/** Undo adjacent inversions, then reverse the removals to recover a reduced word. */
function reducedWord(basis: readonly number[]): number[] {
  const a = basis.slice(),
    word: number[] = [];
  for (let i = a.length; i > 1; i--) {
    for (let j = a.indexOf(i); j < i - 1; j++) {
      [a[j], a[j + 1]] = [a[j + 1], a[j]];
      word.push(j + 1);
    }
  }
  return word.reverse();
}

/** Bilinear product in the permutation basis of the type A Hecke algebra. */
export function multiplyHecke(a: HeckeElement, b: HeckeElement): HeckeElement {
  if (a.strands !== b.strands) throw new RangeError('Strand counts differ');
  validateHecke(a);
  validateHecke(b);
  const budget = { left: 50000 };
  function* products() {
    for (const y of b.terms) {
      for (const x of applyWord(a.terms, reducedWord(y.basis), budget)) {
        yield { basis: x.basis, coefficient: multiplyLaurent(x.coefficient, y.coefficient) };
      }
    }
  }
  return { strands: a.strands, terms: collect(products()) };
}

/**
 * Normalized Ocneanu trace in q and z, with tr(1)=1 and tr(x T_(n-1))=z tr(x).
 * For w = v s_(n-1) ... s_k, cyclicity reduces to the trace of v s_(n-2) ... s_k.
 */
export function ocneanuTrace(element: HeckeElement): Poly {
  validateHecke(element);
  const budget = { left: 50000 };
  const cache = new Map<string, Poly>();
  function traceBasis(basis: readonly number[]): Poly {
    const key = basis.join(',');
    const known = cache.get(key);
    if (known) return known;
    if (!basis.length) return laurent(['q', 'z'], [[[0, 0], 1n]]);
    const n = basis.length;
    const k = basis.indexOf(n);
    const v = basis.filter((x) => x !== n);
    const tail = indices(Math.max(0, n - 2 - k)).map((i) => n - 2 - i);
    const lower = applyWord([{ basis: v, coefficient: one }], tail, budget);
    const result = sum(lower, k < n - 1 ? 1 : 0);
    cache.set(key, result);
    return result;
  }
  function sum(terms: readonly AlgebraTerm[], zPower: number): Poly {
    let result = laurent(['q', 'z'], []);
    for (const { basis, coefficient } of terms) {
      const factor = laurent(
        ['q', 'z'],
        coefficient.terms.map(([p, c]) => [[p[0], zPower], c] as const)
      );
      result = addLaurent(result, multiplyLaurent(factor, traceBasis(basis)));
    }
    return result;
  }
  return sum(element.terms, 0);
}
