# powerIteration

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/eigen/eig.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/eigen/eig.ts)

**Surfaces:** package root

**Usage**

```ts
powerIteration(matrix: DecompositionMatrixInput, options?: { maxIterations?: number; tolerance?: number; }): { value: number; vector: number[]; }
```

**See Also:** [`balanceForEig`](../a-b/balanceForEig.md) · [`eig`](../e/eig.md) · [`eigvals`](../e/eigvals.md)
<!-- END GENERATED -->

Dominant eigenvalue and eigenvector of a square matrix by power iteration.

## Details

- Starts from a random unit vector, multiplies repeatedly, and measures the Rayleigh quotient; the iteration ends when the eigenvalue moves less than `tolerance` (default `1e-12`) relative to its own value, and `maxIterations` (default 1000) caps it.
- Returns `{ value, vector }`; a random start means the vector's sign is not fixed, so a caller compares the dominant value (`|value|` is the spectral radius) rather than an eigenvector.
- Accepts the decomposition reader's matrix inputs.

## Examples

### Basic Examples

```ts
Math.abs(
  powerIteration([
    [3, 0],
    [0, 4],
  ]).value - 4
) < 1e-9; // => true
powerIteration(
  parallelMatrix([
    [3, 0],
    [0, 4],
  ])
).value -
  4 <
  1e-9; // => true
```

## See Also

[`eig`](../e/eig.md), [`spectralRadiusWasm`](../s-2/spectralRadiusWasm.md), [`balanceForEig`](../a-b/balanceForEig.md).
