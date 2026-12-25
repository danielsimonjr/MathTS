# internallyBalancedDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/system-algebra/model-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/system-algebra/model-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
internallyBalancedDecomposition(sys: LtiModelInput): BalancedDecomposition
```

**See Also:** [`controllableDecomposition`](../a-c/controllableDecomposition.md) · [`controllableModelQ`](../a-c/controllableModelQ.md) · [`jordanModelDecomposition`](jordanModelDecomposition.md) · [`minimalStateSpaceModel`](../l-m/minimalStateSpaceModel.md) · [`observableDecomposition`](../n-o/observableDecomposition.md) · [`observableModelQ`](../n-o/observableModelQ.md) · [`outputControllabilityMatrix`](../n-o/outputControllabilityMatrix.md) · [`outputControllableModelQ`](../n-o/outputControllableModelQ.md)
<!-- END GENERATED -->

Internally balanced realization of a stable minimal model.

## Details

- Returns `{ P, sys, singularValues }`, and both Gramians of `sys` equal `diag(singularValues)`.
- The singular values are the Hankel singular values, one per state.
- The model must be stable and minimal.
- [`balreal`](../a-c/balreal.md) performs the balancing with the transformation as its result.

## Examples

### Basic Examples

```ts
internallyBalancedDecomposition(tf([1], [1, 3, 2])).singularValues.length; // => 2
```

## See Also

[`balreal`](../a-c/balreal.md), [`hsvd`](../e-h/hsvd.md), [`minimalStateSpaceModel`](../l-m/minimalStateSpaceModel.md).
