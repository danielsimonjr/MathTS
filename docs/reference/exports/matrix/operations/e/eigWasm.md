# eigWasm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/eigen/eig-wasm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/eigen/eig-wasm.ts)

**Surfaces:** package root

**Usage**

```ts
function eigWasm(matrix: DecompositionMatrixInput, options?: EigOptions): Promise<EigResult>;
```

**See Also:** [`eigvalsWasm`](eigvalsWasm.md) · [`spectralRadiusWasm`](../s-2/spectralRadiusWasm.md)
<!-- END GENERATED -->

Full eigendecomposition, async wrapper (WASM path retired).

## Details

- Returns `Promise<EigResult>` with the same record as `eig`: `values`, `vectors`, `vectorsIm`, `isSymmetric` and `repeatedEigenvalues`.
- The wrapper delegates to the synchronous `eig` kernel and keeps its async signature so existing awaited callers are unaffected.
- An empty (0 x 0) input resolves to the empty record directly; a non-square input still throws a square-matrix error.

## Examples

### Basic Examples

```ts
const result = await eigWasm(
  parallelMatrix([
    [2, 0],
    [0, 3],
  ])
);
result.values.map((v) => v.re).sort(); // => [2, 3]
```

## See Also

[`eig`](eig.md), [`eigvalsWasm`](eigvalsWasm.md), [`svdWasm`](../s-2/svdWasm.md).
