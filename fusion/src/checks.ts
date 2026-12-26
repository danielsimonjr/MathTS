import { CyclotomicNumber as C } from '@danielsimonjr/mathts-algebra';
import type { ModularCategory } from './models.js';
import { fusionLabels } from './ring.js';

type Matrix = readonly (readonly C[])[];
/** Signed integer power in one field. */
export function power(x: C, n: number): C {
  if (!Number.isSafeInteger(n)) throw new RangeError('Expected a safe integral power');
  let y = C.root(x.order, 0);
  if (n < 0) x = x.inverse();
  for (n = Math.abs(n); n; n = Math.floor(n / 2)) {
    if (n % 2) y = y.mul(x);
    if (n > 1) x = x.mul(x);
  }
  return y;
}

/** Product of square matrices. */
export function cyclotomicMatrixProduct(a: Matrix, b: Matrix): C[][] {
  return a.map((row) =>
    row.map((_, j) => row.reduce((s, x, i) => s.add(x.mul(b[i][j])), new C(row[0].order, [])))
  );
}

/** Normalized positive Gauss sum exp(2 pi i c/8). */
export function centralChargePhase(m: ModularCategory): C {
  return m.dimensions
    .reduce((s, d, i) => s.add(d.mul(d).mul(m.T[i])), new C(m.D.order, []))
    .div(m.D);
}

/** Topological central charge modulo eight as a reduced rational. */
export function centralCharge(m: ModularCategory): { numerator: number; denominator: number } {
  const phase = centralChargePhase(m);
  const order = phase.order;
  for (let i = 0; i < order; i++) {
    if (phase.equals(C.root(order, i))) {
      let a = i * 8,
        b = order;
      while (b) [a, b] = [b, a % b];
      return { numerator: (8 * i) / a, denominator: order / a };
    }
  }
  throw new RangeError('The Gauss phase is not a power of the distinguished root');
}

/** Check unitarity, S² = charge conjugation, (ST)³ and the full Verlinde rule exactly. */
export function checkModularData(m: ModularCategory): boolean {
  const { S, T, N, D, dual, dimensions } = m;
  const I = fusionLabels(N.length);
  if (!T[0].equals(1n) || !dimensions[0].equals(1n)) return false;
  const phase = centralChargePhase(m);
  const st = S.map((row) => row.map((v, i) => v.mul(T[i])));
  const cube = cyclotomicMatrixProduct(cyclotomicMatrixProduct(st, st), st);
  const square = cyclotomicMatrixProduct(S, S);
  const unit = cyclotomicMatrixProduct(
    S,
    S.map((row) => row.map((x) => x.conjugate()))
  );
  for (const a of I) {
    if (!T[a].mul(T[a].conjugate()).equals(1n) || !S[0][a].mul(D).equals(dimensions[a]))
      return false;
    for (const b of I) {
      const delta = BigInt(dual[a] === b);
      if (
        !S[a][b].equals(S[b][a]) ||
        !square[a][b].equals(delta) ||
        !unit[a][b].equals(BigInt(a === b)) ||
        !cube[a][b].equals(phase.mul(delta))
      )
        return false;
      // Diagonalization is equivalent to the Verlinde sum by unitarity.
      for (const j of I) {
        if (!Number.isSafeInteger(N[a][b][j]) || N[a][b][j] < 0) return false;
        const lhs = N[a][b].reduce(
          (s, k, c) => (k ? s.add(S[c][j].mul(BigInt(k))) : s),
          new C(D.order, [])
        );
        if (S[0][j].equals(0n) || !lhs.mul(S[0][j]).equals(S[a][j].mul(S[b][j]))) return false;
      }
    }
  }
  return true;
}

/** Exact dimension of the state space of an oriented genus-g surface with labeled points. */
export function verlindeDimension(
  m: ModularCategory,
  genus: number,
  points: readonly number[] = []
): bigint {
  if (
    !Number.isInteger(genus) ||
    genus < 0 ||
    genus > 128 ||
    points.length > 128 ||
    points.some((a) => !m.S[a])
  )
    throw new RangeError('Expected genus and point count up to 128 with valid labels');
  const value = m.S[0]
    .reduce(
      (s, x, i) =>
        s.add(points.reduce((v, a) => v.mul(m.S[a][i]), power(x, 2 - 2 * genus - points.length))),
      new C(m.D.order, [])
    )
    .rational();
  if (!value || value.denominator !== 1n || value.numerator < 0n)
    throw new RangeError('Nonintegral or negative Verlinde dimension');
  return value.numerator;
}

/** Fusion channels for each pair. */
export function channels(m: ModularCategory): number[][][] {
  return m.N.map((row) => row.map((v) => fusionLabels(v.length).filter((i) => v[i])));
}

/** Compare both reassociation paths on every admissible four-object tree. */
export function checkPentagon(m: ModularCategory): boolean {
  const { F, N, D } = m;
  const I = fusionLabels(N.length);
  const P = channels(m);
  // A zero associator would satisfy the polynomial equations vacuously.
  for (const a of I)
    for (const b of I)
      for (const c of I)
        for (const e of P[a][b])
          for (const d of P[e][c])
            for (const h of P[a][b]) {
              if (!N[h][c][d]) continue;
              let entry = new C(D.order, []);
              for (const f of P[b][c])
                if (N[a][f][d])
                  entry = entry.add(F(a, b, c, d, e, f).mul(m.inverseF(a, b, c, d, f, h)));
              if (!entry.equals(BigInt(e === h))) return false;
            }
  for (const a of I)
    for (const b of I)
      for (const c of I)
        for (const d of I)
          for (const e of P[a][b])
            for (const f of P[e][c])
              for (const g of P[f][d])
                for (const h of P[c][d])
                  for (const i of P[b][h]) {
                    if (!N[a][i][g]) continue;
                    const lhs = F(e, c, d, g, f, h).mul(F(a, b, h, g, e, i));
                    let rhs = new C(D.order, []);
                    for (const j of P[b][c])
                      if (N[a][j][f] && N[j][d][i])
                        rhs = rhs.add(
                          F(a, b, c, f, e, j)
                            .mul(F(a, j, d, g, f, i))
                            .mul(F(b, c, d, i, j, h))
                        );
                    if (!lhs.equals(rhs)) return false;
                  }
  return true;
}

/** Check the hexagon with the braiding and its reverse on all admissible trees. */
export function checkHexagon(m: ModularCategory): boolean {
  const { F, R, N, D } = m;
  const I = fusionLabels(N.length);
  const P = channels(m);
  for (const a of I)
    for (const b of I) for (const c of P[a][b]) if (R(a, b, c).equals(0n)) return false;
  // Invert each nonzero braiding once, irrespective of how many trees use it.
  const inverses = N.map((row, a) =>
    row.map((v, b) => v.map((n, c) => (n ? R(b, a, c).inverse() : undefined)))
  );
  for (const reverse of [false, true]) {
    const r = reverse ? (a: number, b: number, c: number) => inverses[a][b][c]! : R;
    for (const a of I)
      for (const b of I)
        for (const c of I)
          for (const e of P[a][b])
            for (const d of P[e][c])
              for (const f of P[a][c]) {
                if (!N[b][f][d]) continue;
                const lhs = r(a, b, e)
                  .mul(F(b, a, c, d, e, f))
                  .mul(r(a, c, f));
                let rhs = new C(D.order, []);
                for (const j of P[b][c])
                  if (N[a][j][d])
                    rhs = rhs.add(
                      F(a, b, c, d, e, j)
                        .mul(r(a, j, d))
                        .mul(F(b, c, a, d, j, f))
                    );
                if (!lhs.equals(rhs)) return false;
              }
  }
  return true;
}
