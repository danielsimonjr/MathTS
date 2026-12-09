import { BigNumber, isBigNumber, isFraction } from '@danielsimonjr/mathts-core';
import { withWorkPrecision } from '../../utils/bignumber/work-precision.js';

type Rows = BigNumber[][];
type Product = (a: Rows, b: Rows) => Rows;
type Factors = { U: Rows; T: Rows };

function decimal(value: unknown): BigNumber {
  if (isBigNumber(value)) return value;
  if (isFraction(value)) return BigNumber.fromFraction(value);
  if (typeof value === 'bigint') return BigNumber.fromBigInt(value);
  if (typeof value === 'number') return BigNumber.fromNumber(value);
  throw new TypeError('schur: only real (number) matrices are supported');
}

function transpose(rows: Rows): Rows {
  return rows[0].map((_, j) => rows.map((row) => row[j]));
}

/** Real Schur factors using shifted QR in decimal arithmetic. */
export function decimalSchur(
  input: unknown[][],
  orthogonalFactor: (a: Rows) => Rows,
  product: Product
): Factors {
  const precision = BigNumber.precision;
  const n = input.length;
  return withWorkPrecision(BigNumber, precision + 12, () => {
    const zero = BigNumber.fromNumber(0);
    const one = BigNumber.fromNumber(1);
    const tolerance = new BigNumber(`1e-${precision + 3}`);
    let T = input.map((row) => row.map(decimal));
    if (T.some((row) => row.some((x) => !x.isFinite())))
      throw new RangeError('schur: expected finite entries');
    const identity = () =>
      Array.from({ length: n }, (_, i) =>
        Array.from({ length: n }, (_, j) => (i === j ? one : zero))
      );
    let U = identity();

    // Extend the orthogonal basis of an active diagonal block to the full space.
    // Update both off-diagonal rectangles as well as the diagonal block.
    const rotate = (start: number, basis: Rows) => {
      const G = identity();
      for (let i = 0; i < basis.length; i++)
        for (let j = 0; j < basis.length; j++) G[start + i][start + j] = basis[i][j];
      T = product(transpose(G), product(T, G));
      U = product(U, G);
    };
    const blocks = [[0, n]];
    let sweeps = 0;
    while (blocks.length) {
      const [lo, hi] = blocks.pop()!;
      const size = hi - lo;
      if (size < 2) continue;
      const p = hi - 2,
        q = hi - 1;
      const a = T[p][p],
        b = T[p][q],
        c = T[q][p],
        d = T[q][q];
      const half = a.minus(d).div(2);
      const bc = b.times(c);
      const disc = half.times(half).plus(bc);
      if (size === 2) {
        if (c.isZero() || disc.isNegative()) continue;
        if (b.isZero()) {
          rotate(lo, [
            [zero, one],
            [one, zero],
          ]);
        } else {
          // Choose the longer eigenvector representation. Using lambda-a and lambda-d
          // directly as offsets avoids subtracting nearly equal large eigenvalues.
          const root = half.isNegative() ? disc.sqrt().negate() : disc.sqrt();
          const u = root.plus(half),
            v = root.minus(half);
          const [x, y] = b.abs().plus(v.abs()).gt(u.abs().plus(c.abs())) ? [b, v] : [u, c];
          const norm = x.times(x).plus(y.times(y)).sqrt();
          const cs = x.div(norm),
            sn = y.div(norm);
          rotate(lo, [
            [cs, sn.negate()],
            [sn, cs],
          ]);
        }
        T[q][p] = zero;
        continue;
      }
      // A negligible lower-left rectangle separates two independent diagonal blocks.
      let split = hi - 1;
      for (; split > lo; split--) {
        let separated = true;
        for (let i = split; i < hi && separated; i++) {
          for (let j = lo; j < split; j++) {
            const x = T[i][j].abs();
            if (x.isZero()) continue;
            const scale = T[i][i].abs().plus(T[j][j].abs());
            if (
              x.gt(scale.times(tolerance)) ||
              x.times(T[j][i].abs()).gt(scale.times(scale).times(tolerance))
            ) {
              separated = false;
              break;
            }
          }
        }
        if (separated) break;
      }
      if (split > lo) {
        for (let i = split; i < hi; i++) for (let j = lo; j < split; j++) T[i][j] = zero;
        blocks.push([lo, split], [split, hi]);
        continue;
      }
      if (++sweeps > 100 * n) throw new Error('schur: decimal QR iteration did not converge');
      const active = T.slice(lo, hi).map((row) => row.slice(lo, hi));
      const shifted = (value: BigNumber) =>
        active.map((row, i) => row.map((x, j) => (i === j ? x.minus(value) : x)));
      let polynomial: Rows;
      if (sweeps % 16 === 0) {
        // A cyclic permutation can have zero trailing diagonal and subdiagonal.
        // Use the active block scale so the exceptional shift still moves the basis.
        const scale = active.reduce(
          (max, row) => row.reduce((v, x) => (x.abs().gt(v) ? x.abs() : v), max),
          zero
        );
        polynomial = shifted(d.plus(scale.times(0.75)));
      } else if (disc.isNegative()) {
        // Real double shift for the conjugate pair of the trailing block.
        polynomial = product(shifted(a), shifted(d));
        for (let i = 0; i < size; i++) polynomial[i][i] = polynomial[i][i].minus(bc);
      } else {
        const root = disc.sqrt();
        const denominator = half.plus(half.isNegative() ? root.negate() : root);
        polynomial = shifted(denominator.isZero() ? d : d.minus(bc.div(denominator)));
      }
      rotate(lo, orthogonalFactor(polynomial));
      blocks.push([lo, hi]);
    }
    const round = (rows: Rows) =>
      rows.map((row) => row.map((x) => x.toSignificantDigits(precision)));
    return { U: round(U), T: round(T) };
  });
}
