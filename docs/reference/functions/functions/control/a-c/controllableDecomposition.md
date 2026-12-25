# controllableDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/system-algebra/model-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/system-algebra/model-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
controllableDecomposition(sys: LtiModelInput, tol = DEFAULT_TOL): ModelDecomposition
```

**See Also:** [`controllableModelQ`](controllableModelQ.md) · [`internallyBalancedDecomposition`](../i-k/internallyBalancedDecomposition.md) · [`jordanModelDecomposition`](../i-k/jordanModelDecomposition.md) · [`minimalStateSpaceModel`](../l-m/minimalStateSpaceModel.md) · [`observableDecomposition`](../n-o/observableDecomposition.md) · [`observableModelQ`](../n-o/observableModelQ.md) · [`outputControllabilityMatrix`](../n-o/outputControllabilityMatrix.md) · [`outputControllableModelQ`](../n-o/outputControllableModelQ.md)
<!-- END GENERATED -->

Controllable subsystem and an orthonormal basis for it.

## Details

- Returns `{ P, sys }`, where the columns of `P` are orthonormal and span the controllable subspace.
- `sys` keeps only the controllable states.
- `tol` is the relative rank tolerance.
- A model with one uncontrollable state reduces to one state.

## Examples

### Basic Examples

```ts
controllableDecomposition(
  ss(
    [
      [1, 0],
      [0, 2],
    ],
    [[1], [0]],
    [[1, 1]],
    [[0]]
  )
).sys.states; // => 1
```

## See Also

[`controllableModelQ`](controllableModelQ.md), [`observableDecomposition`](../n-o/observableDecomposition.md), [`minimalStateSpaceModel`](../l-m/minimalStateSpaceModel.md).
