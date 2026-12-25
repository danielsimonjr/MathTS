# OrderedSchurDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/exact-forms/spectral-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/exact-forms/spectral-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
OrderedSchurDecomposition(A: readonly [number[][], number[][]], order?: SchurOrder): OrderedGeneralizedSchurResult
OrderedSchurDecomposition(A: LinalgMatrixInput, order?: SchurOrder): OrderedSchurResult
```

**See Also:** [`EigenvalueDecomposition`](../e-f/EigenvalueDecomposition.md)
<!-- END GENERATED -->

Schur form with the eigenvalues in a requested order.

## Details

- `OrderedSchurDecomposition(A, order?)` returns `{ Q, T }` with `A = Q·T·Qᵀ` and `T` quasi upper triangular, the eigenvalues ordered by the request: `'DecreasingAbs'` (default), `'IncreasingAbs'`, `'DecreasingRe'`, `'IncreasingRe'`, or a test function whose passing eigenvalues come first.
- A complex conjugate pair stays together as a 2 × 2 diagonal block; the reorder runs through `ordschur` block swaps after the base Schur form.
- With the pair input `[A, B]` the result is the ordered generalized Schur form `{ Q, S, P, T }` for an invertible `B`.

## Options

- `order` — one of the four names (default `'DecreasingAbs'`) or a boolean test on the eigenvalue.

## Examples

### Basic Examples

```ts
OrderedSchurDecomposition(
  [
    [1, 2],
    [0, 3],
  ],
  'DecreasingRe'
).T[0][0]; // => 3
```

## See Also

[`ordschur`](ordschur.md) reorders an existing pair, and [`rsf2csf`](../q-r/rsf2csf.md) converts the real form to the complex one.
