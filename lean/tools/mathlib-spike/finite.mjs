/** Exact, bounded operation targets for reviewed finite Mathlib translations. */
import { readFileSync } from 'node:fs';

const table = new Map(
  Object.entries(JSON.parse(readFileSync(new URL('./operations.json', import.meta.url), 'utf8')))
);
function int(n) {
  if (typeof n !== 'bigint') throw new TypeError('Expected bigint');
  return n;
}
function range(n) {
  if (int(n) < 0n || n > 65536n) throw new RangeError('Finite enumeration limit');
  return Array.from({ length: Number(n) }, (_, i) => BigInt(i));
}
function elements(values) {
  if (!Array.isArray(values) || values.length > 65536)
    throw new RangeError('Expected bounded Finset');
  const unique = new Set();
  for (const n of values) {
    if (int(n) < 0n || unique.has(n)) throw new RangeError('Expected distinct Nat elements');
    unique.add(n);
  }
  return values;
}
function shape(a) {
  if (
    !Array.isArray(a) ||
    !a.length ||
    a.length > 128 ||
    !Array.isArray(a[0]) ||
    !a[0].length ||
    a[0].length > 128
  )
    throw new RangeError('Expected bounded nonempty matrix');
  for (const row of a) {
    if (!Array.isArray(row) || row.length !== a[0].length) throw new RangeError('Ragged matrix');
    for (const n of row) int(n);
  }
  return a[0].length;
}
const implementations = new Map(
  Object.entries({
    range,
    finUniverse: range,
    card: (xs) => BigInt(elements(xs).length),
    filter: (xs, p) =>
      elements(xs).filter((x) => {
        const ok = p(x);
        if (typeof ok !== 'boolean') throw new TypeError('Expected a predicate');
        return ok;
      }),
    sum: (xs, f) => elements(xs).reduce((total, x) => total + int(f(x)), 0n),
    product: (xs, f) => elements(xs).reduce((total, x) => total * int(f(x)), 1n),
    monomial: (n) => new Map([[int(n), 1n]]),
    multiply: (a, b) => {
      const k = shape(a),
        m = shape(b);
      if (k !== b.length) throw new RangeError('Mismatched matrix dimensions');
      return a.map((row) =>
        Array.from({ length: m }, (_, j) => row.reduce((s, x, i) => s + x * b[i][j], 0n))
      );
    },
  })
);
/** Select only an explicitly reviewed target. Callbacks come from trusted callers, never extraction data. */
export function operation(name) {
  const target = implementations.get(table.get(name));
  if (!target) throw new TypeError('Unsupported Mathlib operation: ' + name);
  return target;
}
