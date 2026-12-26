/** Structure constants N[a][b][c] and two-sided duals. The unit is always 0. */
export interface FusionRing {
  readonly N: readonly (readonly (readonly number[])[])[];
  readonly dual: readonly number[];
}

/** Indices of the simple objects. */
export function fusionLabels(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i);
}

/** Validate a based fusion ring of rank up to 16 and infer its dual involution. */
export function fusionRing(N: FusionRing['N']): FusionRing {
  const n = N.length;
  if (n < 1 || n > 16) throw new RangeError('Expected fusion rank 1 to 16');
  const I = fusionLabels(n);
  for (const row of N) {
    if (row.length !== n) throw new RangeError('Expected a cubic tensor');
    for (const product of row)
      if (
        product.length !== n ||
        I.some((i) => !Number.isInteger(product[i]) || product[i] < 0 || product[i] > 100000)
      )
        throw new RangeError('Expected rank-many multiplicities in [0,100000]');
  }
  const dual = N.map((row) => row.findIndex((v) => v[0] === 1));
  for (const a of I) {
    if (dual[dual[a]] !== a) throw new RangeError('Missing two-sided dual');
    for (const b of I) {
      if (
        N[0][a][b] !== Number(a === b) ||
        N[a][0][b] !== Number(a === b) ||
        N[a][b][0] !== Number(dual[a] === b)
      )
        throw new RangeError('Invalid unit or dual multiplicity');
      for (const c of I) {
        if (N[a][b][c] !== N[dual[a]][c][b] || N[a][b][c] !== N[c][dual[b]][a])
          throw new RangeError('Frobenius reciprocity failed');
        for (const d of I) {
          let delta = 0;
          for (const x of I) delta += N[a][b][x] * N[x][c][d] - N[b][c][x] * N[a][x][d];
          if (delta !== 0) throw new RangeError('Fusion is not associative');
        }
      }
    }
  }
  return Object.freeze({
    N: Object.freeze(N.map((row) => Object.freeze(row.map((p) => Object.freeze([...p]))))),
    dual: Object.freeze(dual),
  });
}

/** Multiply two integral linear combinations of simples in the given order. */
export function fusionProduct(
  ring: FusionRing,
  left: readonly bigint[],
  right: readonly bigint[]
): bigint[] {
  const I = fusionLabels(ring.N.length);
  if (left.length !== I.length || right.length !== I.length)
    throw new RangeError('Wrong coefficient vector size');
  return I.map((c) =>
    I.reduce(
      (s, a) => s + I.reduce((t, b) => t + left[a] * right[b] * BigInt(ring.N[a][b][c]), 0n),
      0n
    )
  );
}

/** Tensor product of two based rings with the second index varying fastest. */
export function fusionRingProduct(a: FusionRing, b: FusionRing): FusionRing {
  const n = b.N.length;
  if (a.N.length * n > 16) throw new RangeError('Product rank exceeds 16');
  const I = fusionLabels(a.N.length * n);
  return fusionRing(
    I.map((i) =>
      I.map((j) =>
        I.map(
          (k) =>
            a.N[Math.floor(i / n)][Math.floor(j / n)][Math.floor(k / n)] * b.N[i % n][j % n][k % n]
        )
      )
    )
  );
}

/**
 * Approximate Frobenius–Perron dimensions by positive power iteration.
 * Accept only when each product has relative residual at most the given tolerance.
 */
export function frobeniusPerronDimensions(ring: FusionRing, tolerance = 1e-12): number[] {
  if (!(tolerance > 0 && tolerance < 1)) throw new RangeError('Tolerance must lie in (0,1)');
  const I = fusionLabels(ring.N.length);
  let d = I.map(() => 1 as number);
  for (let i = 0; i < 1024; i++) {
    const products = ring.N.map((row) => row.map((p) => p.reduce((s, c, j) => s + c * d[j], 0)));
    if (products.every((row, a) => row.every((v, b) => Math.abs(v - d[a] * d[b]) <= tolerance * v)))
      return d;
    const sums = products.map((row) => row.reduce((s, v) => s + v, 0));
    d = sums.map((s) => s / sums[0]);
  }
  throw new RangeError('Frobenius–Perron dimensions did not converge');
}

/** Universal degree of each simple, with multiplication table on the degrees. */
export function universalGrading(ring: FusionRing): { degrees: number[]; table: number[][] } {
  const I = fusionLabels(ring.N.length);
  let degrees = [...I];
  // Identify all summands of every product, then close the relation under multiplication.
  for (;;) {
    const seen = new Map<number, number>();
    let changed = false;
    for (const a of I)
      for (const b of I) {
        const key = degrees[a] * I.length + degrees[b];
        for (const c of I)
          if (ring.N[a][b][c]) {
            const y = seen.get(key);
            if (y === undefined) seen.set(key, c);
            else if (degrees[y] !== degrees[c]) {
              const from = degrees[c];
              degrees = degrees.map((x) => (x === from ? degrees[y] : x));
              changed = true;
            }
          }
      }
    if (!changed) break;
  }
  const values = [...new Set(degrees)];
  const reps = values.map((x) => degrees.indexOf(x));
  degrees = degrees.map((x) => values.indexOf(x));
  return {
    degrees,
    table: reps.map((a) => reps.map((b) => degrees[ring.N[a][b].findIndex(Boolean)])),
  };
}
