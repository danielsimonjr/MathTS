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

Spectral radius (|largest eigenvalue|) as a Promise wrapper over power iteration.

## Details

- Returns `Promise<number>`; the WASM path was retired, so the wrapper delegates to the synchronous `powerIteration` and takes the absolute value of its dominant eigenvalue.
- The `maxIterations` and `tolerance` options pass through to the iteration.

## Examples

### Basic Examples

```ts
const radius = await spectralRadiusWasm(
  parallelMatrix([
    [3, 0],
    [0, 4],
  ])
);
Math.abs(radius - 4) < 1e-9; // => true
```

## See Also

[`powerIteration`](../p-2/powerIteration.md), [`eigvalsWasm`](../e/eigvalsWasm.md), [`eigWasm`](../e/eigWasm.md).
