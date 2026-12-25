# balance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/structured-decomps.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/structured-decomps.ts)

**Surfaces:** functions export

**Usage**

```ts
balance(A: LinalgMatrixInput, opts?: 'noperm' | BalanceOptions): BalanceResult
```

**See Also:** [`BunchKaufmanDecomposition`](BunchKaufmanDecomposition.md) · [`CoreNilpotentDecomposition`](../c-1/CoreNilpotentDecomposition.md) · [`JordanDecomposition`](../i-j/JordanDecomposition.md) · [`bunchKaufman`](bunchKaufman.md) · [`clarksonWoodruffTransform`](../c-1/clarksonWoodruffTransform.md) · [`clarkson_woodruff_transform`](../c-1/clarkson_woodruff_transform.md) · [`coreNilpotentDecomposition`](../c-2/coreNilpotentDecomposition-2.md) · [`decomposition`](../d/decomposition.md)
<!-- END GENERATED -->

Balance a square matrix by diagonal similarity and symmetric permutation.

## Details

- `balance(A, opts?)` returns `{ B, T, scale, perm }`: `B` is the balanced matrix, `T` the diagonal similarity with `A·T = T·B`, and `scale`/`perm` the recorded diagonal factors and permutation.
- Balancing reduces a matrix's norm without changing its eigenvalues; `bunchKaufman`- and `eig`-style callers balance first to reduce roundoff.
- `opts` may be the string `'noperm'`, an options object with `noperm`/`permute` and `scale` booleans, or is omitted. Every option combination is implemented by the balancing routine for eigenvalue routines.
- The input must be square and finite.

## Options

- `'noperm'` — skip the symmetric permutation step.
- `options.permute` or `options.noperm` — skip the permutation when `false`/`true`.
- `options.scale` — skip the diagonal scaling when `false`.

## Examples

### Basic Examples

```ts
const r = balance([
  [1, 100],
  [0.01, 1],
]);
r.scale; // => [128, 1]
```

### Scope

```ts
balance([
  [16, 8],
  [0, 4],
]).scale; // => [1, 1]
```

## See Also

[`eigvals`](../e-f/eigvals.md) balances before its QR iteration, and [`matrixBalance`](../m-n/matrixBalance.md) in this category balances for the Schur form.
