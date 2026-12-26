import { CyclotomicNumber as C } from '@danielsimonjr/mathts-algebra';
import { fusionRing, fusionLabels, type FusionRing } from './ring.js';

/** Multiplicity-free modular category with normalized S and ribbon twists T. */
export interface ModularCategory extends FusionRing {
  readonly S: readonly (readonly C[])[];
  readonly T: readonly C[];
  readonly dimensions: readonly C[];
  readonly D: C;
  /** Coefficient from ((ab)e c)d to (a (bc)f)d. */
  F(a: number, b: number, c: number, d: number, e: number, f: number): C;
  /** Inverse associator coefficient, indexed by incoming f then outgoing e. */
  inverseF(a: number, b: number, c: number, d: number, f: number, e: number): C;
  /** Counterclockwise exchange in channel c. */
  R(a: number, b: number, c: number): C;
}

/** Positive square roots of small integers, using quadratic Gauss sums for odd primes. */
function radical(order: number, n: number): C {
  let result = C.root(order, 0);
  for (let p = 2; p <= n; p++) {
    if (n % p) continue;
    n /= p;
    if (n % p === 0) {
      n /= p;
      result = result.mul(BigInt(p));
      p--;
      continue;
    }
    if (p === 2) result = result.mul(C.root(8).add(C.root(8, -1)).embed(order));
    else {
      let sum = new C(order, []);
      for (let j = 0; j < p; j++) sum = sum.add(C.root(p, j * j).embed(order));
      result = result.mul(p % 4 === 1 ? sum : sum.mul(C.root(4, -1).embed(order)));
    }
  }
  return result;
}

/** Memoize only admissible channels. Zero extends F and R to forbidden channels. */
function symbols(
  ring: FusionRing,
  D: C,
  F: ModularCategory['F'],
  R: ModularCategory['R'],
  pointed = false
): Pick<ModularCategory, 'F' | 'inverseF' | 'R'> {
  const cache = new Map<string, C>();
  const zero = new C(D.order, []);
  const N = ring.N;
  return {
    F(a, b, c, d, e, f) {
      if (!(N[a][b][e] && N[e][c][d] && N[b][c][f] && N[a][f][d])) return zero;
      const key = [a, b, c, d, e, f].join(',');
      if (!cache.has(key)) cache.set(key, F(a, b, c, d, e, f));
      return cache.get(key)!;
    },
    inverseF(a, b, c, d, f, e) {
      return pointed ? this.F(a, b, c, d, e, f) : this.F(c, b, a, d, f, e);
    },
    R: (a, b, c) => (N[a][b][c] ? R(a, b, c) : zero),
  };
}

/** Pointed category on Z/n, 1 ≤ n ≤ 8. The twist is exp(pi i m a²/n). */
export function cyclicCategory(n: number, m = n % 2 ? 2 : 1): ModularCategory {
  if (!Number.isInteger(n) || n < 1 || n > 8) throw new RangeError('Expected cyclic order 1 to 8');
  if (!Number.isSafeInteger(m)) throw new RangeError('Expected an integral twist parameter');
  m %= 2 * n;
  const I = fusionLabels(n);
  if ((m * n) % 2 || I.some((a) => a > 0 && (m * a) % n === 0))
    throw new RangeError('Quadratic form is ill-defined or degenerate');
  const ring = fusionRing(I.map((a) => I.map((b) => I.map((c) => Number((a + b) % n === c)))));
  const order = 8 * n;
  const D = radical(order, n);
  const unit = C.root(order, 0);
  const scale = D.div(BigInt(n));
  const phase = (a: number, b: number) => C.root(order, 4 * m * a * b);
  return {
    ...ring,
    D,
    dimensions: I.map(() => unit),
    T: I.map((a) => phase(a, a)),
    S: I.map((a) => I.map((b) => scale.mul(C.root(order, -8 * m * a * b)))),
    ...symbols(
      ring,
      D,
      (a, b, c) => unit.mul((m * a * Math.floor((b + c) / n)) % 2 ? -1n : 1n),
      phase,
      true
    ),
  };
}

/** Truncated quantum Racah sum in a gauge with squared triangle factors. */
function model(k: number, kind: 'su2' | 'ising' | 'fibonacci'): ModularCategory {
  const r = k + 2,
    order = 8 * r;
  const I = kind === 'fibonacci' ? [0, 2] : fusionLabels(k + 1);
  const ring = fusionRing(
    I.map((a) =>
      I.map((b) =>
        I.map((c) =>
          Number(
            Math.abs(a - b) <= c && c <= Math.min(a + b, 2 * k - a - b) && (a + b + c) % 2 === 0
          )
        )
      )
    )
  );
  const z = (j: number) => C.root(order, j);
  const zero = new C(order, []),
    one = z(0);
  const sin2 = (a: number) =>
    z(4 * a)
      .sub(z(-4 * a))
      .mul(z(-2 * r));
  const scale = sin2(1).inverse();
  const q = fusionLabels(r).map((a) => sin2(a).mul(scale));
  const fact = [one];
  for (let a = 1; a < r; a++) fact.push(fact[a - 1].mul(q[a]));
  const inv = fact.map((a) => a.inverse());
  function triangle(a: number, b: number, c: number): C {
    const s = (a + b + c) / 2;
    return fact[s - a]
      .mul(fact[s - b])
      .mul(fact[s - c])
      .mul(inv[s + 1]);
  }
  function recouple(i: number, j: number, l: number, t: number, x: number, y: number): C {
    const [a, b, c, d, e, f] = [i, j, l, t, x, y].map((v) => I[v]);
    const A = [a + b + e, c + d + e, b + c + f, a + d + f].map((v) => v / 2);
    const B = [a + b + c + d, a + c + e + f, b + d + e + f].map((v) => v / 2);
    let sum = zero;
    for (let s = Math.max(...A); s <= Math.min(k, ...B); s++) {
      let term = fact[s + 1];
      for (const v of A) term = term.mul(inv[s - v]);
      for (const v of B) term = term.mul(inv[v - s]);
      sum = (s + B[0]) % 2 ? sum.sub(term) : sum.add(term);
    }
    if (kind === 'ising' && (a * b * c) % 2) sum = sum.mul(-1n);
    return sum
      .mul(q[e + 1])
      .mul(triangle(a, b, e))
      .mul(triangle(e, c, d));
  }
  const casimir = (a: number) => a * (a + 2);
  const twist = (a: number) =>
    kind === 'ising' ? z(-2 * casimir(a) + 2 * r * (a % 2)) : z(2 * casimir(a));
  function exchange(i: number, j: number, t: number): C {
    const [a, b, c] = [I[i], I[j], I[t]];
    const power = casimir(c) - casimir(a) - casimir(b) + 4 * r * ((a + b - c) / 2);
    return kind === 'ising' ? z(-power + 2 * r * ((a * b) % 2)) : z(power);
  }
  const D = kind === 'fibonacci' ? sin2(2) : radical(order, 2 * r).mul(scale);
  const normal = D.inverse();
  const dimensions = I.map((a) => q[a + 1]);
  const S = I.map((a) =>
    I.map((b) =>
      sin2((a + 1) * (b + 1))
        .mul(scale)
        .mul(normal)
    )
  );
  return { ...ring, D, dimensions, T: I.map(twist), S, ...symbols(ring, D, recouple, exchange) };
}

/** SU(2) at level 1 through 8, indexed by twice the spin. */
export function su2Category(level: number): ModularCategory {
  if (!Number.isInteger(level) || level < 1 || level > 8)
    throw new RangeError('Expected SU(2) level 1 to 8');
  return model(level, 'su2');
}

/** Even subcategory of SU(2) level 3, with labels 1 and τ. */
export function fibonacciCategory(): ModularCategory {
  return model(3, 'fibonacci');
}

/** Ising category ordered as 1, σ, ψ with twist exp(pi i/8) on σ. */
export function isingCategory(): ModularCategory {
  return model(2, 'ising');
}
