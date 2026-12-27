# outputControllableModelQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/system-algebra/model-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/system-algebra/model-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
outputControllableModelQ(sys: LtiModelInput, tol = DEFAULT_TOL): boolean
```

**See Also:** [`controllableDecomposition`](../a-c/controllableDecomposition.md) · [`controllableModelQ`](../a-c/controllableModelQ.md) · [`internallyBalancedDecomposition`](../i-k/internallyBalancedDecomposition.md) · [`jordanModelDecomposition`](../i-k/jordanModelDecomposition.md) · [`minimalStateSpaceModel`](../l-m/minimalStateSpaceModel.md) · [`observableDecomposition`](observableDecomposition.md) · [`observableModelQ`](observableModelQ.md) · [`outputControllabilityMatrix`](outputControllabilityMatrix.md)
<!-- END GENERATED -->

Whether the outputs of a model can be steered to any value.

## Details

- The test is full row rank of the [`outputControllabilityMatrix`](outputControllabilityMatrix.md).
- `tol` is the relative rank tolerance and defaults to `1e-12`.
- A double integrator whose output is the position is output controllable.
- Full state controllability is a stronger condition, tested by [`controllableModelQ`](../a-c/controllableModelQ.md).

## Examples

### Basic Examples

```ts
outputControllableModelQ(
  ss(
    [
      [0, 1],
      [0, 0],
    ],
    [[0], [1]],
    [[1, 0]],
    [[0]]
  )
); // => true
```

## See Also

[`outputControllabilityMatrix`](outputControllabilityMatrix.md), [`controllableModelQ`](../a-c/controllableModelQ.md), [`observableModelQ`](observableModelQ.md).
