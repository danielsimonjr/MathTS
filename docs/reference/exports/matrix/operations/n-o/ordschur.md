# ordschur

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/schur-reorder.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/schur-reorder.ts)

**Surfaces:** functions export

**Usage**

```ts
ordschur(U: LinalgMatrixInput, T: LinalgMatrixInput, select: SchurSelect): OrdSchurResult
```

**See Also:** [`cdf2rdf`](../c-1/cdf2rdf.md) · [`ordeig`](ordeig.md) · [`ordqz`](ordqz.md) · [`rsf2csf`](../q-r/rsf2csf.md)
<!-- END GENERATED -->

Reorder a real Schur decomposition by an eigenvalue rule.

## Details

- `ordschur(U, T, select)` swaps the diagonal blocks of the real Schur form until the selected eigenvalues sit first: `select` is `'lhp'` (eigenvalues with negative real part), `'rhp'`, `'udi'` (inside the unit disk), `'udo'`, a boolean test, or a `0/1` list per eigenvalue.
- Returns `{ U, T }`, both factors permuted so `U·T·Uᵀ` still equals the original matrix.

## Options

- `select` — `'lhp'`, `'rhp'`, `'udi'`, `'udo'`, a test function, or a per-eigenvalue `0/1` list.

## Examples

### Basic Examples

```ts
ordschur(
  [
    [1, 0],
    [0, 1],
  ],
  [
    [2, 1],
    [0, -1],
  ],
  'lhp'
).T[0][0]; // => -1
```

## See Also

[`OrderedSchurDecomposition`](OrderedSchurDecomposition.md) runs the decomposition and reordering in one call, and [`rsf2csf`](../q-r/rsf2csf.md) converts the form.
