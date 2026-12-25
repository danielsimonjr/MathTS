# eigvalsWasm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/eigen/eig-wasm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/eigen/eig-wasm.ts)

**Surfaces:** package root

**Usage**

```ts
function eigvalsWasm(
  matrix: DecompositionMatrixInput,
  options?: Omit<EigOptions, 'computeVectors'>
): Promise<Array<{ re: number; im: number }>>;
```

**See Also:** [`eigWasm`](eigWasm.md) · [`spectralRadiusWasm`](../s-2/spectralRadiusWasm.md)
<!-- END GENERATED -->

The Promise-wrapped eigenvalues of a square matrix.

## Details

- `await eigvalsWasm(A, options?)` resolves to the array of `{ re, im }` eigenvalues of [`eigvals`](../e/eig.md); the WASM path was retired, and the wrapper only keeps the `async` shape for the callers that `await` it.
- The `options` object of [`eig`](../e/eig.md) applies, except the vector options, which an eigenvalue-only call does not take.
- [`eigWasm`](eigWasm.md) adds the eigenvectors, and [`spectralRadiusWasm`](../s-2/spectralRadiusWasm.md) reduces the same computation to one number.

## Examples

### Basic Examples

- `await eigvalsWasm([[2, 0], [0, 3]])` resolves to `[{re: 2, im: 0}, {re: 3, im: 0}]`.

## See Also

[`eigvals`](../e/eig.md) is the synchronous call, and [`eigWasm`](eigWasm.md) the full result.
