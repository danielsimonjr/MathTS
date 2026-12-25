# observableModelQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/system-algebra/model-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/system-algebra/model-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
observableModelQ(sys: LtiModelInput, tol = DEFAULT_TOL): boolean
```

**See Also:** [`controllableDecomposition`](../a-c/controllableDecomposition.md) · [`controllableModelQ`](../a-c/controllableModelQ.md) · [`internallyBalancedDecomposition`](../i-k/internallyBalancedDecomposition.md) · [`jordanModelDecomposition`](../i-k/jordanModelDecomposition.md) · [`minimalStateSpaceModel`](../l-m/minimalStateSpaceModel.md) · [`observableDecomposition`](observableDecomposition.md) · [`outputControllabilityMatrix`](outputControllabilityMatrix.md) · [`outputControllableModelQ`](outputControllableModelQ.md)
<!-- END GENERATED -->

Whether every state of a model is observable.

## Details

- A transfer function is tested in its state-space realization.
- `tol` is the relative rank tolerance and defaults to `1e-12`.
- A state that no output reaches reports `false`.
- [`observableDecomposition`](observableDecomposition.md) returns the observable part instead.

## Examples

### Basic Examples

```ts
observableModelQ(
  ss(
    [
      [-1, 0],
      [0, 2],
    ],
    [[1], [1]],
    [[1, 0]],
    [[0]]
  )
); // => false
observableModelQ(tf([1], [1, 1])); // => true
```

## See Also

[`observableDecomposition`](observableDecomposition.md), [`controllableModelQ`](../a-c/controllableModelQ.md), [`outputControllableModelQ`](outputControllableModelQ.md).
