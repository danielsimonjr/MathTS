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

The dominant eigenvalue and eigenvector of a square matrix by power iteration.

## Details

- `powerIteration(A)` repeatedly multiplies a normalized random start vector by `A` and returns the Rayleigh quotient `{ value, vector }` once the eigenvalue stops moving.
- `value` converges to the eigenvalue of largest magnitude; an eigenvalue of the same magnitude with the opposite sign can prevent convergence, and a zero dominant eigenvalue never moves the loop.
- The loop stops after `maxIterations` rounds (default `1000`) or when the eigenvalue moves less than `tolerance` (default `1e-12`) relative to itself.
- The example asserts the value only: the sign of the converged `vector` depends on the random start.

## Examples

### Basic Examples

```ts
powerIteration([
  [2, 1],
  [1, 2],
]).value; // => 3
```

## See Also

[`eig`](../e/eig.md) computes every eigenvalue, and [`spectralRadiusWasm`](../s-2/spectralRadiusWasm.md) is the absolute value of the same iteration wrapped for `await`.
