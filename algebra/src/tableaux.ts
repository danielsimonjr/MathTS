/** Young tableaux in English notation, with the longest row at the top. */
import { laurent, type LaurentPolynomial, type LaurentTerm } from './laurent.js';

/** Rows of positive entries. Semistandard rows increase weakly and columns strictly. */
export type YoungTableau = readonly (readonly number[])[];

/** Check the shape and bound the cost of the non-enumerative algorithms. */
function cells(shape: readonly number[], max = 4096): number {
  let n = 0;
  let previous = Infinity;
  for (const width of shape) {
    if (!Number.isSafeInteger(width) || width < 1 || width > previous) {
      throw new RangeError('Expected a nonincreasing partition with positive parts');
    }
    n += width;
    if (n > max) throw new RangeError(`Shape exceeds ${max} cells`);
    previous = width;
  }
  return n;
}

/** Hook lengths, including the cell itself, aligned with the rows of the partition. */
export function hookLengths(shape: readonly number[]): number[][] {
  cells(shape);
  const heights = Array<number>(shape[0] ?? 0).fill(0);
  const result: number[][] = [];
  for (let i = shape.length - 1; i >= 0; i--) {
    result[i] = Array.from({ length: shape[i] }, (_, j) => shape[i] - j + heights[j]++);
  }
  return result;
}

/** Number of standard tableaux by the hook-length formula, including the empty tableau. */
export function standardTableauCount(shape: readonly number[]): bigint {
  const hooks = hookLengths(shape);
  let factorial = 1n;
  let denominator = 1n;
  let n = 0n;
  for (const row of hooks) {
    for (const h of row) {
      factorial *= ++n;
      denominator *= BigInt(h);
    }
  }
  return factorial / denominator;
}

/**
 * Traverse the skew shape outer/inner in row-reading order (right to left,
 * top to bottom). The right and upper neighbours are already known. For
 * Littlewood–Richardson fillings each prefix must be a lattice word.
 */
function visitFillings(
  outer: readonly number[],
  inner: readonly number[],
  alphabet: number,
  weight: readonly number[] | undefined,
  lattice: boolean,
  visit: (rows: number[][], counts: number[]) => void
): void {
  const size = cells(outer, 32) - cells(inner, 32);
  if (!Number.isInteger(alphabet) || alphabet < 0 || alphabet > 32) {
    throw new RangeError('Expected an alphabet size from 0 to 32');
  }
  if (weight) {
    for (const n of weight) {
      if (!Number.isSafeInteger(n) || n < 0) throw new RangeError('Invalid weight');
    }
    if (weight.reduce((s, n) => s + n, 0) !== size) return;
  }
  if (inner.some((width, i) => width > (outer[i] ?? 0))) return;
  const rows = outer.map((width) => Array<number>(width).fill(0));
  const counts = Array<number>(alphabet).fill(0);
  const order: [number, number][] = [];
  const heights = Array<number>(outer[0] ?? 0).fill(0);
  for (let r = 0; r < outer.length; r++) {
    for (let c = outer[r] - 1; c >= (inner[r] ?? 0); c--) {
      order.push([r, c]);
      heights[c] = r + 1;
    }
  }
  let states = 0;
  function fill(index: number): void {
    if (++states > 100000) throw new RangeError('Tableau search exceeds 100000 states');
    if (index === order.length) {
      visit(rows, counts);
      return;
    }
    const [r, c] = order[index];
    const above = rows[r - 1]?.[c] ?? 0;
    // Reserve one larger letter for every cell below this one.
    const right = Math.min(rows[r][c + 1] ?? alphabet, alphabet - (heights[c] - r - 1));
    let available = 0;
    if (weight) for (let k = 0; k < above; k++) available += weight[k] - counts[k];
    for (let label = above + 1; label <= right; label++) {
      const k = label - 1;
      if (weight) {
        // The cells to the left must also fit below the chosen label.
        available += weight[k] - counts[k];
        if (counts[k] === weight[k] || available < c - (inner[r] ?? 0) + 1) continue;
      }
      if (lattice && k > 0 && counts[k] === counts[k - 1]) continue;
      rows[r][c] = label;
      counts[k]++;
      fill(index + 1);
      counts[k]--;
    }
  }
  fill(0);
}

/** Enumerate straight tableaux, returning independent snapshots of the rows. */
function listFillings(
  shape: readonly number[],
  alphabet: number,
  weight?: readonly number[]
): number[][][] {
  const result: number[][][] = [];
  visitFillings(shape, [], alphabet, weight, false, (rows) => {
    if (result.length === 10000) throw new RangeError('More than 10000 tableaux');
    result.push(rows.map((row) => row.slice()));
  });
  return result;
}

/** All standard tableaux, each using every integer from 1 through the size once. */
export function standardTableaux(shape: readonly number[]): number[][][] {
  const n = cells(shape, 32);
  return listFillings(shape, n, Array<number>(n).fill(1));
}

/** All semistandard tableaux with entries between 1 and alphabet, inclusive. */
export function semistandardTableaux(shape: readonly number[], alphabet: number): number[][][] {
  return listFillings(shape, alphabet);
}

/** Count semistandard tableaux with weight[i] occurrences of i+1. */
export function kostkaNumber(shape: readonly number[], weight: readonly number[]): bigint {
  let count = 0n;
  visitFillings(shape, [], weight.length, weight, false, () => {
    count++;
  });
  return count;
}

/** Schur polynomial as the weight generating function of semistandard tableaux. */
export function schurPolynomial(
  shape: readonly number[],
  variables: readonly string[]
): LaurentPolynomial {
  const terms: LaurentTerm[] = [];
  visitFillings(shape, [], variables.length, undefined, false, (_, counts) => {
    terms.push([counts.slice(), 1n]);
  });
  return laurent(variables, terms);
}

/** Coefficient of s_outer in the product s_left times s_right. */
export function littlewoodRichardson(
  left: readonly number[],
  right: readonly number[],
  outer: readonly number[]
): bigint {
  cells(right, 32);
  let count = 0n;
  visitFillings(outer, left, right.length, right, true, () => {
    count++;
  });
  return count;
}

/** Validate a letter used by the Robinson–Schensted–Knuth correspondence. */
function letter(value: number): void {
  if (!Number.isSafeInteger(value) || value < 1)
    throw new RangeError('Expected positive integer letters');
}

/**
 * Row insertion for a word or a lexicographically sorted two-row array.
 * With one argument the supplied word is the bottom row and the top row is 1,…,n.
 */
export function rsk(
  first: readonly number[],
  second?: readonly number[]
): { insertion: number[][]; recording: number[][] } {
  const bottom = second ?? first;
  if (first.length !== bottom.length || first.length > 4096)
    throw new RangeError('Expected equal row lengths up to 4096');
  const insertion: number[][] = [];
  const recording: number[][] = [];
  for (let i = 0; i < bottom.length; i++) {
    const top = second ? first[i] : i + 1;
    let x = bottom[i];
    letter(top);
    letter(x);
    if (second && i > 0 && (top < first[i - 1] || (top === first[i - 1] && x < bottom[i - 1])))
      throw new RangeError('Pairs must be in lexicographic order');
    for (let r = 0; ; r++) {
      const row = (insertion[r] ??= []);
      const j = row.findIndex((y) => y > x);
      if (j < 0) {
        row.push(x);
        (recording[r] ??= []).push(top);
        break;
      }
      [x, row[j]] = [row[j], x];
    }
  }
  return { insertion, recording };
}

/** Copy a validated semistandard tableau for reverse insertion. */
function checkedRows(rows: YoungTableau): number[][] {
  cells(rows.map((row) => row.length));
  return rows.map((row, r) =>
    Array.from(row, (value, c) => {
      letter(value);
      if ((c > 0 && value < row[c - 1]) || (r > 0 && value <= rows[r - 1][c]))
        throw new RangeError('Expected a semistandard tableau');
      return value;
    })
  );
}

/** Recover the sorted biword. For an ordinary word, read the bottom row. */
export function inverseRsk(
  insertion: YoungTableau,
  recording: YoungTableau
): { top: number[]; bottom: number[] } {
  const p = checkedRows(insertion);
  const q = checkedRows(recording);
  if (p.length !== q.length || p.some((row, i) => row.length !== q[i].length))
    throw new RangeError('Tableau shapes differ');
  const top: number[] = [];
  const bottom: number[] = [];
  while (q.length) {
    // Equal recording letters occupy a horizontal strip. Undo its rightmost cell first.
    let r = 0;
    for (let i = 1; i < q.length; i++) {
      if (q[i][q[i].length - 1] > q[r][q[r].length - 1]) r = i;
    }
    top.push(q[r].pop()!);
    let x = p[r].pop()!;
    if (q[r].length === 0) {
      q.pop();
      p.pop();
    }
    for (let i = r - 1; i >= 0; i--) {
      let j = p[i].length - 1;
      while (p[i][j] >= x) j--;
      [x, p[i][j]] = [p[i][j], x];
    }
    bottom.push(x);
  }
  return { top: top.reverse(), bottom: bottom.reverse() };
}
