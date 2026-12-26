import { Fraction } from '@danielsimonjr/mathts-core';
import {
  laurent,
  divideLaurentExact,
  multiplyLaurent,
  type LaurentPolynomial,
} from '@danielsimonjr/mathts-algebra';
import {
  cartanData,
  check,
  weightDot,
  labels,
  transposeCartan,
  type CartanData,
  type Weight,
} from './roots.js';

/** A weight together with its multiplicity in a character. */
export interface WeightTerm {
  weight: number[];
  multiplicity: bigint;
}

function factors(data: CartanData, v: Weight): [number, number][] {
  return data.positiveCoroots.map((h) => {
    const b = h.reduce((s, x) => s + x, 0);
    return [b + weightDot(h, v), b];
  });
}
function dimension(data: CartanData, v: Weight): bigint {
  let numerator = 1n,
    denominator = 1n;
  for (const [a, b] of factors(data, v)) {
    numerator *= BigInt(a);
    denominator *= BigInt(b);
  }
  return numerator / denominator;
}

/**
 * Weyl dimension formula for a dominant highest weight in Dynkin labels.
 * @example weylDimension('E8',[0,0,0,0,0,0,0,1]) // 248n
 */
export function weylDimension(type: string, highest: Weight): bigint {
  const data = cartanData(type);
  labels(data, highest);
  return dimension(data, highest);
}

/**
 * Quadratic Casimir (λ, λ+2ρ) with long roots of squared length 2.
 * @example casimirEigenvalue('A1',[1]).toFraction() // "3/2"
 */
export function casimirEigenvalue(type: string, highest: Weight): Fraction {
  const data = cartanData(type);
  labels(data, highest);
  let result = new Fraction(0);
  data.fundamentalWeights.forEach((row, i) =>
    row.forEach((entry, j) => {
      result = result.add(entry.mul(new Fraction(highest[i] * (highest[j] + 2) * data.lengths[j])));
    })
  );
  return result.div(new Fraction(Math.max(...data.lengths)));
}

function character(data: CartanData, highest: Weight): WeightTerm[] {
  const { cartan, rank, lengths } = data;
  const columns = transposeCartan(cartan);
  const roots = data.positiveRoots.map((r) => {
    const labels = cartan.map((row) => weightDot(row, r));
    const scaled = r.map((x, i) => x * lengths[i]);
    return { labels, scaled, norm: weightDot(scaled, labels) };
  });
  const terms: WeightTerm[] = [];
  const processed = new Map<string, bigint>();
  const seen = new Set([highest.join()]);
  const layers: { weight: number[]; difference: number[] }[][] = [
    [{ weight: [...highest], difference: Array<number>(rank).fill(0) }],
  ];
  let budget = 4_000_000;
  // For each known weight with positive i-label m the entire length-m string
  // down to its reflection occurs. Process these candidates by root height.
  for (let level = 0; level < layers.length; level++) {
    for (const { weight, difference } of layers[level] ?? []) {
      let multiplicity = 1n;
      if (level > 0) {
        const denominator = BigInt(
          difference.reduce((sum, k, i) => sum + k * lengths[i] * (highest[i] + weight[i] + 2), 0)
        );
        let numerator = 0n;
        for (const root of roots) {
          const higher = weight.slice();
          const offset = weightDot(weight, root.scaled);
          for (let k = 1; ; k++) {
            check(--budget >= 0, 'Character work limit exceeded');
            for (let i = 0; i < rank; i++) higher[i] += root.labels[i];
            const m = processed.get(higher.join());
            if (!m) break;
            numerator += 2n * BigInt(offset + k * root.norm) * m;
          }
        }
        check(
          denominator > 0n && numerator > 0n && numerator % denominator === 0n,
          'Invalid Freudenthal recurrence'
        );
        multiplicity = numerator / denominator;
      }
      processed.set(weight.join(), multiplicity);
      terms.push({ weight, multiplicity });
      for (let i = 0; i < rank; i++) {
        for (let k = 1; k <= weight[i]; k++) {
          check(--budget >= 0 && level + k <= 4096, 'Character work limit exceeded');
          const next = weight.map((x, j) => x - k * columns[i][j]);
          const key = next.join();
          if (seen.has(key)) continue;
          check(seen.size < 10000, 'Character weight limit exceeded');
          seen.add(key);
          const diff = difference.slice();
          diff[i] += k;
          (layers[level + k] ??= []).push({ weight: next, difference: diff });
        }
      }
    }
  }
  return terms;
}

/**
 * Full character in Dynkin labels with exact Freudenthal multiplicities.
 * @example lieCharacter('A2',[1,1]).find(t=>t.weight.join()==='0,0')?.multiplicity // 2n
 */
export function lieCharacter(type: string, highest: Weight): WeightTerm[] {
  const data = cartanData(type);
  labels(data, highest);
  return character(data, highest);
}

// Fold shifted weights to the open dominant chamber. A wall contributes zero.
function fold(data: CartanData, terms: WeightTerm[]): WeightTerm[] {
  const out = new Map<string, WeightTerm>();
  for (const term of terms) {
    let v = term.weight.map((x) => x + 1);
    let m = term.multiplicity;
    let i: number;
    while ((i = v.findIndex((x) => x < 0)) !== -1) {
      v = v.map((x, j) => x - v[i] * data.cartan[j][i]);
      m = -m;
    }
    if (v.includes(0)) continue;
    const weight = v.map((x) => x - 1);
    const key = weight.join();
    const prev = out.get(key);
    out.set(key, { weight, multiplicity: (prev?.multiplicity ?? 0n) + m });
  }
  return [...out.values()].filter((x) => x.multiplicity !== 0n);
}

/**
 * Decompose a tensor product by the shifted Weyl action on the smaller character.
 * @example tensorDecomposition('A1',[1],[1]).map(t=>t.weight) // [[2],[0]]
 */
export function tensorDecomposition(type: string, left: Weight, right: Weight): WeightTerm[] {
  const data = cartanData(type);
  labels(data, left);
  labels(data, right);
  if (dimension(data, left) > dimension(data, right)) [left, right] = [right, left];
  return fold(
    data,
    character(data, left).map(({ weight, multiplicity }) => ({
      weight: weight.map((x, i) => x + right[i]),
      multiplicity,
    }))
  );
}

/**
 * Restrict to a connected Dynkin subdiagram. Give its one-based nodes in target numbering.
 * The central torus of a Levi subgroup is omitted.
 * @example branchCharacter('A2',[1,0],'A1',[1]).map(t=>t.weight) // [[1],[0]]
 */
export function branchCharacter(
  type: string,
  highest: Weight,
  target: string,
  nodes: Weight
): WeightTerm[] {
  const data = cartanData(type),
    sub = cartanData(target);
  labels(data, highest);
  check(
    Array.isArray(nodes) &&
      nodes.length === sub.rank &&
      new Set(nodes).size === nodes.length &&
      Array.from(nodes).every((i) => Number.isInteger(i) && i > 0 && i <= data.rank),
    'Invalid subdiagram nodes'
  );
  check(
    nodes.every((x, i) => nodes.every((y, j) => data.cartan[x - 1][y - 1] === sub.cartan[i][j])),
    'Subdiagram Cartan matrix mismatch'
  );
  return fold(
    sub,
    character(data, highest).map(({ weight, multiplicity }) => ({
      weight: nodes.map((i) => weight[i - 1]),
      multiplicity,
    }))
  );
}

/**
 * Quantum Weyl dimension in q, with short roots of squared length 2.
 * @example formatLaurent(quantumDimension('A1',[2])) // "q^2 + 1 + q^-2"
 */
export function quantumDimension(type: string, highest: Weight): LaurentPolynomial {
  const data = cartanData(type);
  labels(data, highest);
  const powers = new Map<number, number>();
  for (const [i, [a, b]] of factors(data, highest).entries()) {
    const r = data.positiveRoots[i];
    const scale =
      weightDot(
        r.map((x, j) => x * data.lengths[j]),
        data.cartan.map((row) => weightDot(row, r))
      ) / 2;
    for (const [n, sign] of [
      [a, 1],
      [b, -1],
    ])
      powers.set(n * scale, (powers.get(n * scale) ?? 0) + sign);
  }
  let numerator = laurent(['q'], [[[0], 1n]]);
  let denominator = numerator;
  let remaining = 512;
  for (const [n, k] of powers) {
    if (!k || n === 1) continue;
    remaining -= n * Math.abs(k);
    check(remaining >= 0, 'Quantum dimension degree budget exceeded');
    const factor = laurent(
      ['q'],
      Array.from({ length: n }, (_, i) => [[n - 1 - 2 * i], 1n] as const)
    );
    for (let i = 0; i < Math.abs(k); i++) {
      if (k > 0) numerator = multiplyLaurent(numerator, factor);
      else denominator = multiplyLaurent(denominator, factor);
    }
  }
  return divideLaurentExact(numerator, denominator, 'Z');
}
