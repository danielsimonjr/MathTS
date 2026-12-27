# svd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/svd/svd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/svd/svd.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
svd<const TOpts extends SVDOptions | 'econ' | 'full' | undefined = undefined>(matrix: DecompositionMatrixInput, options?: TOpts): SVDReturn<TOpts>
```

<!-- END GENERATED -->

Singular value decomposition `A = U·diag(S)·Vᵀ`.

## Details

- `svd(A)` returns `{ U, S, V, rank }`. The columns of `U` and `V` hold the left and right singular vectors. The estimated rank counts numerically significant singular values.
- `S` comes out in descending order.

## Options

- `options.fullMatrices` — full-size `U`, `V` when `true` (default `false`).
- `options.computeUv` — skip the factors when `false`.

## Examples

### Basic Examples

```ts
const r = svd([
  [3, 0],
  [0, 4],
]);
r.S; // => [4, 3]
```

### Options

When only the singular values are needed, request the array directly.

```ts
svd(
  [
    [3, 0],
    [0, 4],
    [0, 0],
  ],
  { computeUv: false }
); // => [4, 3]
```

## See Also

[`svdvals`](../s-3/svdvals.md) drops the factors and [`svdBatched`](svdBatched.md) batches pages.
