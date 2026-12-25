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

The Promise-wrapped eigendecomposition of a square matrix.

## Details

- `await eigWasm(A, options?)` resolves to the `{ values, vectors, vectorsIm, isSymmetric, repeatedEigenvalues }` result of [`eig`](eig.md) — the WASM eig path was retired after it measured slower than the JavaScript kernel, and the wrapper keeps the `async` shape only so existing `await` callers are unaffected.
- The wrapper converts `A` from every accepted decomposition input and rejects a non-square one before the call; an empty matrix resolves to the all-empty result.
- [`eigvalsWasm`](eigvalsWasm.md) skips the vectors, and [`spectralRadiusWasm`](../s-2/spectralRadiusWasm.md) reduces the result to the dominant eigenvalue's magnitude.

## Examples

### Basic Examples

- `await eigWasm([[2, 0], [0, 3]])` resolves to `{ values: [{re: 2, im: 0}, {re: 3, im: 0}], ... }`, the exact result of `eig`.

## See Also

[`eig`](eig.md) is the synchronous decomposition the wrapper delegates to.
