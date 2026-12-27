# minimalStateSpaceModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/system-algebra/model-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/system-algebra/model-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
minimalStateSpaceModel(sys: LtiModelInput, tol: number = MINREAL_TOLERANCE): StateSpaceModel
```

**See Also:** [`controllableDecomposition`](../a-c/controllableDecomposition.md) · [`controllableModelQ`](../a-c/controllableModelQ.md) · [`internallyBalancedDecomposition`](../i-k/internallyBalancedDecomposition.md) · [`jordanModelDecomposition`](../i-k/jordanModelDecomposition.md) · [`observableDecomposition`](../n-o/observableDecomposition.md) · [`observableModelQ`](../n-o/observableModelQ.md) · [`outputControllabilityMatrix`](../n-o/outputControllabilityMatrix.md) · [`outputControllableModelQ`](../n-o/outputControllableModelQ.md)
<!-- END GENERATED -->

Minimal state-space realization of any LTI model.

## Details

- Returns a model that is both controllable and observable, with the same transfer matrix.
- `tol` is the relative tolerance of the reduction and defaults to the `sqrt(eps)` of [`minreal`](../l-m/minreal.md).
- A transfer function is realized and reduced, so the state count is the number of distinct dynamics.
- `(s + 1) / (s^2 + 3s + 2)` reduces to one state.

## Examples

### Basic Examples

```ts
minimalStateSpaceModel(tf([1, 1], [1, 3, 2])).states; // => 1
```

## See Also

[`minreal`](minreal.md), [`sminreal`](../s-1/sminreal.md), [`controllableDecomposition`](../a-c/controllableDecomposition.md).
