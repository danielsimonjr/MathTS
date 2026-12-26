import { integerModuleMap, type AbelianInvariants } from './integer-modules.js';

/** Signed one-based generator indices. A negative index denotes an inverse. */
export type GroupWord = readonly number[];

/** Presentation on generators 1,...,generators with the listed words equal to identity. */
export interface GroupPresentation {
  readonly generators: number;
  readonly relators: readonly GroupWord[];
}

/** Right action on cosets. Row zero is the subgroup. Columns alternate g and its inverse. */
export interface CosetAction {
  readonly index: number;
  readonly table: readonly (readonly number[])[];
  readonly representatives: readonly GroupWord[];
}

/** A transitive action with a distinguished coset and generators for its stabilizer. */
export interface LowIndexSubgroup extends CosetAction {
  readonly subgroupGenerators: readonly GroupWord[];
}

/** Cancel adjacent inverse pairs without imposing any additional relations. */
export function freeReduce(word: GroupWord): number[] {
  const result: number[] = [];
  for (const letter of word) {
    if (!Number.isSafeInteger(letter) || letter === 0)
      throw new RangeError('Expected a nonzero signed generator index');
    if (result.at(-1) === -letter) result.pop();
    else result.push(letter);
  }
  return result;
}

function column(x: number): number {
  return 2 * (Math.abs(x) - 1) + (x < 0 ? 1 : 0);
}

function symbolOf(c: number): number {
  return (1 + Math.floor(c / 2)) * (c % 2 === 0 ? 1 : -1);
}

function checkedWords(n: number, words: readonly GroupWord[]): number[][] {
  if (!Number.isInteger(n) || n < 0 || n > 16)
    throw new RangeError('Expected at most 16 generators');
  if (words.length > 128 || words.reduce((k, w) => k + w.length, 0) > 4096)
    throw new RangeError('At most 128 words and 4096 letters per list');
  return words.map((word) => {
    if (word.some((x) => Math.abs(x) > n)) throw new RangeError('Unknown presentation generator');
    return freeReduce(word);
  });
}

/** Smith invariant factors of the quotient by the exponent-sum relations. */
export function abelianization(group: GroupPresentation): AbelianInvariants {
  const words = checkedWords(group.generators, group.relators);
  const rows = Array.from({ length: group.generators }, () => Array<bigint>(words.length).fill(0n));
  words.forEach((word, j) => {
    for (const x of word) rows[Math.abs(x) - 1][j] += x > 0 ? 1n : -1n;
  });
  return integerModuleMap(rows, words.length).cokernel;
}

/** Number cosets by discovery from row zero, giving a representative for each. */
function action(rows: number[][]): CosetAction {
  const labels = new Map([[0, 0]]);
  const representatives: number[][] = [[]];
  const table: number[][] = [];
  for (const [old, i] of labels) {
    table.push(
      rows[old].map((target, g) => {
        if (!labels.has(target)) {
          labels.set(target, labels.size);
          representatives.push([...representatives[i], symbolOf(g)]);
        }
        return labels.get(target)!;
      })
    );
  }
  return { index: table.length, table, representatives };
}

class EnumerationLimit extends RangeError {}

function checkLimit(limit: number): void {
  if (!Number.isInteger(limit) || limit < 1 || limit > 1024)
    throw new RangeError('Expected a coset limit from 1 to 1024');
}

/**
 * Felsch-style Todd–Coxeter enumeration. A two-sided scan either identifies
 * endpoints or determines the only missing transition. Allocate one coset
 * only after all such deductions have stabilized. Limits count allocated
 * cosets (including later coincidences) and individual transition probes.
 */
export function toddCoxeter(
  group: GroupPresentation,
  subgroup: readonly GroupWord[] = [],
  limit = 256
): CosetAction {
  checkLimit(limit);
  const n = group.generators;
  const relators = checkedWords(n, group.relators).map((w) => w.map(column));
  const stabilizers = checkedWords(n, subgroup).map((w) => w.map(column));
  const blank = () => Array<number>(2 * n).fill(-1);
  const parent = [0];
  const rows = [blank()];
  let work = 0;
  function find(a: number): number {
    while (parent[a] !== a) {
      parent[a] = parent[parent[a]];
      a = parent[a];
    }
    return a;
  }
  function step(a: number, g: number): number {
    if (++work > 2_000_000) throw new EnumerationLimit('Todd–Coxeter transition limit exceeded');
    const b = rows[a][g];
    return b < 0 ? -1 : find(b);
  }
  function merge(a: number, b: number): void {
    const pending = [[a, b]];
    while (pending.length) {
      const [x, y] = pending.pop()!;
      const i = find(x),
        j = find(y);
      if (i === j) continue;
      const keep = Math.min(i, j),
        drop = Math.max(i, j);
      parent[drop] = keep;
      for (let g = 0; g < 2 * n; g++) {
        const u = step(keep, g),
          v = step(drop, g);
        if (v < 0) continue;
        if (u < 0) rows[keep][g] = v;
        else if (u !== v) pending.push([u, v]);
      }
    }
  }
  function link(a: number, g: number, b: number): void {
    rows[a][g] = b;
    rows[b][g ^ 1] = a;
  }
  function scan(start: number, word: number[]): boolean {
    let a = start,
      b = start,
      i = 0,
      j = word.length - 1;
    while (i <= j) {
      const next = step(a, word[i]);
      if (next < 0) break;
      a = next;
      i++;
    }
    while (i <= j) {
      const prev = step(b, word[j] ^ 1);
      if (prev < 0) break;
      b = prev;
      j--;
    }
    if (i === j) {
      link(a, word[i], b);
      return true;
    }
    if (i > j && a !== b) {
      merge(a, b);
      return true;
    }
    return false;
  }
  for (;;) {
    let changed = false;
    for (const word of stabilizers) if (scan(0, word)) changed = true;
    for (let i = 0; i < rows.length; i++) {
      if (find(i) !== i) continue;
      for (const word of relators) if (scan(find(i), word)) changed = true;
    }
    if (changed) continue;
    const first = rows.findIndex((row, i) => find(i) === i && row.includes(-1));
    if (first < 0) return action(rows.map((row) => row.map((k) => (k < 0 ? k : find(k)))));
    if (rows.length >= limit) throw new EnumerationLimit('Todd–Coxeter coset limit exceeded');
    const next = rows.length;
    parent.push(next);
    rows.push(blank());
    link(first, rows[first].indexOf(-1), next);
  }
}

/** Decide by free reduction or a completed regular action. A budget failure is inconclusive. */
export function presentedWordIdentity(
  group: GroupPresentation,
  word: GroupWord,
  limit = 256
): boolean | 'unknown' {
  checkLimit(limit);
  checkedWords(group.generators, group.relators);
  const [w] = checkedWords(group.generators, [word]);
  if (!w.length) return true;
  try {
    const { table } = toddCoxeter(group, [], limit);
    return w.reduce((i, x) => table[i][column(x)], 0) === 0;
  } catch (error) {
    if (error instanceof EnumerationLimit) return 'unknown';
    throw error;
  }
}

/** Schreier generators of the stabilizer of the root in this right action. */
function stabilizer(cosets: CosetAction): LowIndexSubgroup {
  const words = new Map<string, number[]>();
  const { table, representatives } = cosets;
  table.forEach((row, i) => {
    for (let g = 0; g < row.length; g += 2) {
      const inverse = Array.from(representatives[row[g]], (x) => -x).reverse();
      const word = freeReduce([...representatives[i], symbolOf(g), ...inverse]);
      if (word.length) words.set(word.join(','), word);
    }
  });
  return { ...cosets, subgroupGenerators: [...words.values()] };
}

/**
 * All subgroups up to the given index, retaining conjugate subgroups.
 * Label each transitive rooted action by first discovery in row/column order.
 * Only the next unused label can be introduced. This removes relabelings.
 */
export function lowIndexSubgroups(group: GroupPresentation, maxIndex: number): LowIndexSubgroup[] {
  if (!Number.isInteger(maxIndex) || maxIndex < 1 || maxIndex > 8)
    throw new RangeError('Expected maximum index from 1 to 8');
  const n = group.generators;
  const relators = checkedWords(n, group.relators).map((w) => w.map(column));
  const blank = () => Array<number>(2 * n).fill(-1);
  const rows = [blank()];
  const results: LowIndexSubgroup[] = [];
  let probes = 0;
  let states = 0;
  function search(): void {
    if (++states > 100000) throw new EnumerationLimit('Subgroup search state limit exceeded');
    for (let i = 0; i < rows.length; i++) {
      for (const word of relators) {
        let j = i;
        for (const g of word) {
          if (++probes > 2_000_000)
            throw new EnumerationLimit('Subgroup search transition limit exceeded');
          j = rows[j][g];
          if (j < 0) break;
        }
        if (j >= 0 && j !== i) return;
      }
    }
    const i = rows.findIndex((row) => row.includes(-1));
    if (i < 0) {
      if (results.length >= 10000) throw new EnumerationLimit('Subgroup result limit exceeded');
      results.push(stabilizer(action(rows)));
      return;
    }
    const g = rows[i].indexOf(-1);
    const available = Math.min(rows.length + 1, maxIndex);
    for (let j = 0; j < available; j++) {
      const fresh = j === rows.length;
      if (fresh) rows.push(blank());
      if (rows[j][g ^ 1] !== -1) continue;
      rows[i][g] = j;
      rows[j][g ^ 1] = i;
      search();
      rows[i][g] = -1;
      rows[j][g ^ 1] = -1;
      if (fresh) rows.pop();
    }
  }
  search();
  return results.sort((a, b) => a.index - b.index);
}
