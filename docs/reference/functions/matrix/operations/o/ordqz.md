# ordqz

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/schur-reorder.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/schur-reorder.ts)

**Surfaces:** functions export

**Usage**

```ts
ordqz(AA: LinalgMatrixInput, BB: LinalgMatrixInput, Q: LinalgMatrixInput, Z: LinalgMatrixInput, select: SchurSelect): OrdQzResult
```

**See Also:** [`cdf2rdf`](../c-1/cdf2rdf.md) · [`ordeig`](ordeig.md) · [`ordschur`](ordschur.md) · [`rsf2csf`](../q-r/rsf2csf.md)
<!-- END GENERATED -->

Reorder a generalized Schur (QZ) decomposition by an eigenvalue rule.

## Details

- `ordqz(AA, BB, Q, Z, select)` swaps the diagonal blocks of the QZ pair until the selected generalized eigenvalues sit in the leading blocks; `select` is `'lhp'`, `'rhp'`, `'udi'`, `'udo'`, a boolean test, or a `0/1` list per eigenvalue.
- Returns `{ AA, BB, Q, Z }` — all four inputs permuted consistently, so the transformed pair still satisfies its QZ relations.

## Options

- `select` — `'lhp'` (left half plane), `'rhp'`, `'udi'` (inside unit disk), `'udo'` (outside), a test function, or a per-eigenvalue `0/1` list.

## Examples

### Basic Examples

```ts
typeof ordqz(
  [
    [2, 1],
    [0, 3],
  ],
  [
    [1, 0],
    [0, 1],
  ],
  [
    [1, 0],
    [0, 1],
  ],
  [
    [1, 0],
    [0, 1],
  ],
  'rhp'
).AA; // => 'object'
```

## See Also

[`ordschur`](ordschur.md) is the single-matrix variant and [`gsvd`](../g-i/gsvd.md) another matrix-pair factorization.
