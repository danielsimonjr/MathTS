# hermiteNormalForm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/integer-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/integer-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
hermiteNormalForm(A: ReadonlyArray<readonly (number | bigint)[]>): bigint[][]
```

**See Also:** [`lll`](../i-l/lll.md) · [`smithNormalForm`](../r-t/smithNormalForm.md)
<!-- END GENERATED -->

Reduce an integer matrix to row-style Hermite normal form by unimodular row operations.

## Details

- `hermiteNormalForm(A)` returns the upper-triangular row echelon form of the integer matrix `A` over the integers.
- The nonzero pivots are positive, and entries above each pivot are reduced into `[0, pivot)`; the result is a bigint matrix.
- Number and bigint entries can be mixed in the input.

## Examples

### Basic Examples

```ts
hermiteNormalForm([
  [2, 0],
  [0, 3],
]); // => [[2n, 0n], [0n, 3n]]
hermiteNormalForm([
  [1, 2],
  [3, 4],
]); // => [[1n, 0n], [0n, 2n]]
```

### Scope

```ts
hermiteNormalForm([[2]]); // => [[2n]]
```

## See Also

[`smithNormalForm`](../r-t/smithNormalForm.md) for the diagonal form under row and column operations and [`lll`](../i-l/lll.md) for lattice basis reduction.
