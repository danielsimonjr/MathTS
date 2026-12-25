# svd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/svd/svd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/svd/svd.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
svd<const TOpts extends SVDOptions | 'econ' | 'full' | undefined = undefined>(matrix: DecompositionMatrixInput, options?: TOpts): SVDReturn<TOpts>
```

**See Also:** [`cond`](../c-1/cond.md) · [`lowRankApprox`](../l/lowRankApprox.md) · [`norm2`](../n-o/norm2.md) · [`normFro`](../n-o/normFro.md) · [`pinv`](../p-1/pinv.md) · [`singularValues`](../s-1/singularValues.md)
<!-- END GENERATED -->

Singular value decomposition `A = U·diag(S)·Vᵀ`.

## Details

- `svd(A, options?)` returns `{ U, S, V }` (or `{ U, S, Vh? ... }` — see the source type `SvdResult` for the exact keys) for dense 2-D input; `fullMatrices` (default `false`) pads the factors to full size and `computeUv: false` returns only `S`.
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

## See Also

[`svdvals`](../s-3/svdvals.md) drops the factors and [`svdBatched`](svdBatched.md) batches pages.
