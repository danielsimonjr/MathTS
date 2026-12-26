import { CyclotomicNumber as C } from '@danielsimonjr/mathts-algebra';
import { checkWord } from './diagram.js';

/**
 * Seifert matrix for the canonical disc and band surface of a braid closure.
 * Generators run along consecutive bands at the same position.
 */
export function seifertMatrix(strands: number, word: readonly number[]): bigint[][] {
  checkWord(strands, word);
  const last = new Map<number, number>();
  const cycles: number[][] = [];
  for (const [b, letter] of word.entries()) {
    const i = Math.abs(letter);
    if (last.has(i)) cycles.push([i, last.get(i)!, b]);
    last.set(i, b);
  }
  // Join disconnected components by unknotted tubes. Each tube
  // contributes one null generator to the connected Seifert form.
  if (cycles.length + strands - 1 - last.size > 128)
    throw new RangeError('Seifert matrix limit is 128 cycles');
  for (let i = 1; i < strands; i++) if (!last.has(i)) cycles.push([i, -1, -1]);
  return cycles.map(([i, a, b]) =>
    cycles.map(([j, x, y]) => {
      if (a < 0 || x < 0) return 0n;
      // Half twists give the framing. A shared band contributes to
      // only one push-off, determined by the sign of that band.
      if (i === j) {
        if (a === x) return BigInt(-(Math.sign(word[a]) + Math.sign(word[b])) / 2);
        if (b === x && word[b] > 0) return 1n;
        if (a === y && word[a] < 0) return -1n;
      }
      // At a shared disc, two chords cross exactly when their endpoints
      // alternate. Push towards the next disc in the stack.
      if (j === i + 1) {
        if (a < x && x < b && b < y) return 1n;
        if (x < a && a < y && y < b) return -1n;
      }
      return 0n;
    })
  );
}

// Sign of U_(n-1)(x/2), scaled by d^(n-1) at x = b/d.
function sineSign(n: number, b: bigint, d: bigint): bigint {
  let prior = 0n,
    current = 1n;
  for (let k = 1; k < n; k++) [prior, current] = [current, b * current - d * d * prior];
  return current;
}

// Isolate the second largest root of U_(n-1)(x/2), x=2 cos(2π/n).
// For n≥4, the endpoints are between the adjacent roots at π/n and
// 3π/n, using that n sin(c/n) increases with n and 9 < π² < 10.
function realSign(z: C): number {
  const rational = z.rational();
  if (rational) return rational.numerator > 0n ? 1 : rational.numerator < 0n ? -1 : 0;
  const n = z.order;
  let d = BigInt(n * n);
  let low = 2n * d - 40n,
    high = 2n * d - 20n;
  // Twice the real part equals Σ c_j P_j(x), P_j(2 cos θ)=2 cos(jθ).
  // On [-2,2] the derivative of P_j is bounded in magnitude by j².
  const common = z.coefficients.reduce((p, c) => p * c.denominator, 1n);
  const coefficients = z.coefficients.map((c) => c.numerator * (common / c.denominator));
  const error = coefficients.reduce((s, x, i) => s + (x < 0n ? -x : x) * BigInt(i * i), 0n);
  for (let attempt = 0; attempt < 8; attempt++) {
    for (let k = 0; k < 32; k++) {
      const mid = low + high;
      d *= 2n;
      const s = sineSign(n, mid, d);
      low = s < 0n ? 2n * low : mid;
      high = s > 0n ? 2n * high : mid;
    }
    let previous = 2n,
      current = low,
      value = 2n * coefficients[0];
    for (let j = 1; j < n; j++) {
      value = value * d + current * coefficients[j];
      [previous, current] = [current, low * current - previous * d * d];
    }
    const bound = error * (high - low) * d ** BigInt(n - 2);
    if (value > bound) return 1;
    if (value < -bound) return -1;
  }
  throw new RangeError('Unable to isolate the sign of the real cyclotomic pivot');
}

/**
 * Signature of (1−ω)V + (1−conjugate(ω))Vᵀ for the closed braid,
 * where ω = exp(2πi power/order). Zero eigenvalues contribute zero.
 */
export function levineTristramSignature(
  strands: number,
  word: readonly number[],
  order: number,
  power = 1
): number {
  if (!Number.isInteger(order) || order < 1 || order > 32)
    throw new RangeError('Root order must be from 1 to 32');
  const factor = C.root(order, 0).sub(C.root(order, power));
  const v = seifertMatrix(strands, word);
  if (v.length > 16) throw new RangeError('Levine–Tristram limit is 16 cycles');
  let h = v.map((row, i) => row.map((x, j) => factor.mul(x).add(factor.conjugate().mul(v[j][i]))));
  let signature = 0;
  while (h.length) {
    let p = h.findIndex((row, i) => !row[i].equals(0n));
    if (p < 0) {
      p = h.findIndex((row) => row.some((x) => !x.equals(0n)));
      if (p < 0) break;
      // Replace e_p by e_p + conjugate(h_pj) e_j to obtain
      // the positive diagonal entry 2 |h_pj|² by congruence.
      const j = h[p].findIndex((x) => !x.equals(0n));
      const c = h[p][j];
      h[p] = h[p].map((x, k) => x.add(c.mul(h[j][k])));
      for (const row of h) row[p] = row[p].add(c.conjugate().mul(row[j]));
    }
    const pivot = h[p][p];
    signature += realSign(pivot);
    const inv = pivot.inverse();
    const keep = h.map((_, i) => i).filter((i) => i !== p);
    h = keep.map((i) => {
      const scale = h[i][p].mul(inv);
      return keep.map((j) => h[i][j].sub(scale.mul(h[p][j])));
    });
  }
  return signature;
}
