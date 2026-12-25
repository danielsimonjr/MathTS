# spectralRadiusWasm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/eigen/eig-wasm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/eigen/eig-wasm.ts)

**Surfaces:** package root

**Usage**

```ts
function spectralRadiusWasm(
  matrix: DecompositionMatrixInput,
  options?: { maxIterations?: number; tolerance?: number }
): Promise<number>;
```

**See Also:** [`eigWasm`](../e/eigWasm.md) · [`eigvalsWasm`](../e/eigvalsWasm.md)
<!-- END GENERATED -->

The spectral radius of a square matrix through power iteration.

## Details

- `await spectralRadiusWasm(A, options?)` resolves to `|λ|` of the dominant eigenvalue — the same iteration and the same `{ maxIterations, tolerance }` options as [`powerIteration`](../p-2/powerIteration.md).
- The WASM path was retired (it measured slower than the JavaScript kernel), and the wrapper keeps the `async` shape only so existing `await` callers are unaffected.
- A dominant eigenvalue pair of equal magnitude with opposite signs can stop the iteration before it converges; see [`powerIteration`](../p-2/powerIteration.md) for the same limits.

## Examples

### Basic Examples

- `await spectralRadiusWasm([[2, 0], [0, -3]])` resolves to `3`.

## See Also

[`powerIteration`](../p-2/powerIteration.md) is the iteration underneath, and [`eigWasm`](../e/eigWasm.md) the full eigendecomposition.
