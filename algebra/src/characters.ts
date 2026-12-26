import { Fraction } from '@danielsimonjr/mathts-core';
import { CyclotomicNumber as C } from './cyclotomic.js';

/** Ordinary irreducible characters. Columns correspond to the listed conjugacy classes. */
export interface ExactCharacterTable {
  readonly classes: readonly (readonly number[])[];
  readonly exponent: number;
  readonly characters: readonly (readonly C[])[];
}

type Table = readonly (readonly number[])[];

/** Check identity, inverses and associativity before using class algebra identities. */
function groupData(table: Table) {
  const n = table.length;
  if (!n || n > 24) throw new RangeError('Expected a group of order 1 to 24');
  const ids = Array.from({ length: n }, (_, i) => i);
  const inverses = ids.map((i) => {
    const row = table[i];
    if (
      row.length !== n ||
      row[0] !== i ||
      table[0][i] !== i ||
      ids.some((j) => !Number.isInteger(row[j]) || row[j] < 0 || row[j] >= n)
    )
      throw new RangeError('Invalid multiplication table with identity 0');
    const inverse = row.indexOf(0);
    if (inverse < 0) throw new RangeError('Missing inverse');
    return inverse;
  });
  for (const i of ids)
    for (const j of ids)
      for (const k of ids) {
        if (table[table[i][j]][k] !== table[i][table[j][k]])
          throw new RangeError('Non-associative table');
      }
  const classes: number[][] = [];
  const owner = ids.map(() => -1);
  for (const g of ids) {
    if (owner[g] >= 0) continue;
    const orbit = Array.from(new Set(ids.map((x) => table[table[x][g]][inverses[x]]))).sort(
      (a, b) => a - b
    );
    for (const h of orbit) owner[h] = classes.length;
    classes.push(orbit);
  }
  const orders = classes.map(([g]) => {
    let k = 1;
    for (let h = g; h !== 0; h = table[h][g]) k++;
    return k;
  });
  const exponent = ids.map((i) => i + 1).find((e) => orders.every((k) => e % k === 0))!;
  return { classes, orders, owner, exponent };
}

/**
 * Each class sum Z_i acts on an irreducible of degree d by a scalar
 * lambda_i = |C_i| chi(g_i) / d. Tabulate the relations Z_i Z_j = sum c_ijk Z_k.
 */
function classProducts(table: Table, classes: number[][], owner: number[]) {
  const products: { i: number; j: number; terms: [number, bigint][] }[] = [];
  for (let i = 1; i < classes.length; i++) {
    for (let j = i; j < classes.length; j++) {
      const counts = classes.map(() => 0);
      for (const x of classes[i]) for (const y of classes[j]) counts[owner[table[x][y]]]++;
      const terms: [number, bigint][] = [];
      counts.forEach((count, k) => {
        if (count) terms.push([k, BigInt(count / classes[k].length)]);
      });
      products.push({ i, j, terms });
    }
  }
  return products.sort((a, b) => a.terms.length - b.terms.length);
}

/** An element of order m acts diagonally with d eigenvalues among the m-th roots of unity. */
function possibleScalars(exponent: number, m: number, d: number, size: number): C[] {
  const roots = Array.from({ length: m }, (_, i) => C.root(exponent, i * (exponent / m)));
  const choices = new Map<string, C>();
  function choose(start: number, left: number, sum: C): void {
    if (left === 0) {
      const key = sum.coefficients.map((q) => q.toFraction()).join(',');
      if (!choices.has(key)) choices.set(key, sum.mul(new Fraction(size, d)));
      return;
    }
    for (let j = start; j < m; j++) choose(j, left - 1, sum.add(roots[j]));
  }
  choose(0, d, new C(exponent, []));
  return Array.from(choices.values());
}

/**
 * Compute the ordinary complex character table of a finite group from a Cayley
 * table indexed from zero. Search the one-dimensional characters of its center
 * algebra, using exact roots of unity. Throw if the work budget is exhausted.
 */
export function characterTable(table: Table): ExactCharacterTable {
  const { classes, orders, owner, exponent } = groupData(table);
  const products = classProducts(table, classes, owner);
  const characters: C[][] = [];
  const zero = new C(exponent, []);
  const one = new C(exponent, [1n]);
  let budget = 100000;
  function search(values: (C | undefined)[], degree: number): void {
    // Deduce any remaining scalar appearing alone on the right side.
    let changed = true;
    while (changed) {
      changed = false;
      for (const { i, j, terms } of products) {
        const a = values[i],
          b = values[j];
        if (!a || !b) continue;
        if (--budget < 0) throw new RangeError('Character search limit exceeded');
        const missing = terms.filter(([k]) => !values[k]);
        if (missing.length > 1) continue;
        let residual = a.mul(b);
        for (const [k, count] of terms) {
          const value = values[k];
          if (value) residual = residual.sub(count === 1n ? value : value.mul(count));
        }
        if (missing.length === 0) {
          if (!residual.equals(zero)) return;
        } else {
          const [k, count] = missing[0];
          values[k] = count === 1n ? residual : residual.div(count);
          changed = true;
        }
      }
    }
    let next = -1;
    for (let i = 1; i < values.length; i++) {
      if (!values[i] && (next < 0 || orders[i] < orders[next])) next = i;
    }
    if (next >= 0) {
      for (const scalar of possibleScalars(exponent, orders[next], degree, classes[next].length)) {
        const branch = values.slice();
        branch[next] = scalar;
        search(branch, degree);
      }
      return;
    }
    // The norm fixes the degree for this central character.
    const row = values.map((v, i) => v!.mul(new Fraction(degree, classes[i].length)));
    const norm = row.reduce(
      (sum, x, i) => sum.add(x.mul(x.conjugate()).mul(BigInt(classes[i].length))),
      zero
    );
    if (norm.equals(BigInt(table.length))) characters.push(row);
  }
  // The squares of the character degrees sum to |G| and each degree divides |G|.
  for (let d = 1; d * d <= table.length - classes.length + 1; d++) {
    if (table.length % d !== 0) continue;
    const values = Array<C | undefined>(classes.length).fill(undefined);
    values[0] = one;
    search(values, d);
  }
  if (characters.length !== classes.length) throw new Error('Incomplete character table');
  return { classes, exponent, characters };
}
