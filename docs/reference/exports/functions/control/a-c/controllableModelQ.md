# controllableModelQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/system-algebra/model-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/system-algebra/model-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
controllableModelQ(sys: LtiModelInput, tol = DEFAULT_TOL): boolean
```

**See Also:** [`controllableDecomposition`](controllableDecomposition.md) · [`internallyBalancedDecomposition`](../i-k/internallyBalancedDecomposition.md) · [`jordanModelDecomposition`](../i-k/jordanModelDecomposition.md) · [`minimalStateSpaceModel`](../l-m/minimalStateSpaceModel.md) · [`observableDecomposition`](../n-o/observableDecomposition.md) · [`observableModelQ`](../n-o/observableModelQ.md) · [`outputControllabilityMatrix`](../n-o/outputControllabilityMatrix.md) · [`outputControllableModelQ`](../n-o/outputControllableModelQ.md)
<!-- END GENERATED -->

Whether every state of a model is controllable.

## Details

- A transfer function is tested in its state-space realization.
- `tol` is the relative rank tolerance and defaults to `1e-12`.
- A state with no input path reports `false`, and a single-input single-output realisation of a transfer function reports `true`.
- [`controllableDecomposition`](controllableDecomposition.md) returns the controllable part instead.

## Examples

### Basic Examples

```ts
controllableModelQ(
  ss(
    [
      [1, 0],
      [0, 2],
    ],
    [[1], [0]],
    [[1, 1]],
    [[0]]
  )
); // => false
controllableModelQ(tf([1], [1, 1])); // => true
```

## See Also

[`controllableDecomposition`](controllableDecomposition.md), [`observableModelQ`](../n-o/observableModelQ.md), [`outputControllableModelQ`](../n-o/outputControllableModelQ.md).
