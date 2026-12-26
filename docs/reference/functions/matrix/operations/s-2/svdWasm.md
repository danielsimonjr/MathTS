# svdWasm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/svd/svd-wasm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/svd/svd-wasm.ts)

**Surfaces:** package root

**Usage**

```ts
function svdWasm(matrix: DecompositionMatrixInput, options?: SVDOptions): Promise<SVDResult>;
```

<!-- END GENERATED -->

Thin (economy) SVD as a Promise wrapper over the JS kernel.

## Details

- Returns `Promise<SVDResult>` with `{ U (m x k), S (k), V (n x k), rank }` truncated to `k = min(m, n)` so the thin shape is unchanged from when a WASM kernel ran it.
- The WASM SVD was retired after it measured 0.4–0.7× of the Golub-Reinsch JS path, so the wrapper delegates to `svd` and keeps the async signature.
- `rank` counts the singular values above `rankTolerance` (default `1e-10`).

## Examples

### Basic Examples

```ts
const r = await svdWasm(
  parallelMatrix([
    [3, 0],
    [0, 4],
  ])
);
Array.from(r.S); // => [4, 3]
```

## See Also

[`qrPivoted`](../q-r/qrPivoted.md), [`eigWasm`](../e/eigWasm.md).
