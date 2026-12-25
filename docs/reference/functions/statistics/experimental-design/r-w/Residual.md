# Residual

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/doe-utilities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/doe-utilities.ts)

**Surfaces:** functions export

**Usage**

```ts
Residual(observed: readonly number[] | Float64Array, predicted: readonly number[] | Float64Array): number[]
Residual(X: readonly (readonly number[])[], y: readonly number[] | Float64Array, beta: readonly number[] | Float64Array): number[]
Residual(model: LinearModelClass | OlsResult, type?: ResidualType): number[]
```

**See Also:** [`addReplicates`](../a-e/addReplicates.md) · [`addruns`](../a-e/addruns.md) · [`coefci`](../a-e/coefci.md) · [`doelabel`](../a-e/doelabel.md) · [`effects`](../a-e/effects.md) · [`effectsgraph`](../a-e/effectsgraph.md) · [`randomize`](randomize.md) · [`randomizeRunOrder`](randomizeRunOrder.md)
<!-- END GENERATED -->

Regression residuals in the raw, Pearson, standardized or studentized form.

## Details

- `Residual(observed, predicted)` subtracts, `Residual(X, y, beta)` subtracts the fit `X beta`, and `Residual(model, type?)` reads a fitted model; `type` is 'raw' (default), 'pearson', 'standardized' or 'studentized'.

## Examples

### Basic Examples

```ts
Residual([10, 12], [9, 11]); // => [1, 1]
```

## See Also

{coefci@experimental-design} gives the coefficient limits.
