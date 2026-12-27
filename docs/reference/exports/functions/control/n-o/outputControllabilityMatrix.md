# outputControllabilityMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/system-algebra/model-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/system-algebra/model-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
outputControllabilityMatrix(sys: LtiModelInput): number[][]
```

**See Also:** [`controllableDecomposition`](../a-c/controllableDecomposition.md) · [`controllableModelQ`](../a-c/controllableModelQ.md) · [`internallyBalancedDecomposition`](../i-k/internallyBalancedDecomposition.md) · [`jordanModelDecomposition`](../i-k/jordanModelDecomposition.md) · [`minimalStateSpaceModel`](../l-m/minimalStateSpaceModel.md) · [`observableDecomposition`](observableDecomposition.md) · [`observableModelQ`](observableModelQ.md) · [`outputControllableModelQ`](outputControllableModelQ.md)
<!-- END GENERATED -->

Output controllability matrix `[C B, C A B, ..., C A^(n-1) B, D]`.

## Details

- The matrix has one row per output and `m (n + 1)` columns for `m` inputs.
- Full row rank means the outputs can be steered to any value.
- A double integrator with a velocity output gives the single row `[0, 1, 0]`.
- [`outputControllableModelQ`](outputControllableModelQ.md) is the rank test on this matrix.

## Examples

### Basic Examples

```ts
outputControllabilityMatrix(
  ss(
    [
      [0, 1],
      [0, 0],
    ],
    [[0], [1]],
    [[1, 0]],
    [[0]]
  )
); // => [[0,1,0]]
```

## See Also

[`outputControllableModelQ`](outputControllableModelQ.md), [`controllabilityMatrix`](../a-c/controllabilityMatrix.md), [`ctrb`](../a-c/ctrb.md).
