# observableDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/system-algebra/model-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/system-algebra/model-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
observableDecomposition(sys: LtiModelInput, tol = DEFAULT_TOL): ModelDecomposition
```

**See Also:** [`controllableDecomposition`](../a-c/controllableDecomposition.md) · [`controllableModelQ`](../a-c/controllableModelQ.md) · [`internallyBalancedDecomposition`](../i-k/internallyBalancedDecomposition.md) · [`jordanModelDecomposition`](../i-k/jordanModelDecomposition.md) · [`minimalStateSpaceModel`](../l-m/minimalStateSpaceModel.md) · [`observableModelQ`](observableModelQ.md) · [`outputControllabilityMatrix`](outputControllabilityMatrix.md) · [`outputControllableModelQ`](outputControllableModelQ.md)
<!-- END GENERATED -->

Observable subsystem and an orthonormal basis for it.

## Details

- Returns `{ P, sys }`, where the columns of `P` span the orthogonal complement of the unobservable subspace.
- `sys` keeps only the observable states.
- `tol` is the relative rank tolerance.
- A model whose output reaches only one of two states reduces to one state.

## Examples

### Basic Examples

```ts
observableDecomposition(
  ss(
    [
      [-1, 0],
      [0, 2],
    ],
    [[1], [1]],
    [[1, 0]],
    [[0]]
  )
).sys.states; // => 1
```

## See Also

[`observableModelQ`](observableModelQ.md), [`controllableDecomposition`](../a-c/controllableDecomposition.md), [`minimalStateSpaceModel`](../l-m/minimalStateSpaceModel.md).
