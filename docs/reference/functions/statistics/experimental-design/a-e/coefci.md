# coefci

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/doe-utilities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/doe-utilities.ts)

**Surfaces:** functions export

**Usage**

```ts
coefci(model: LinearModelClass | CoefCiModelLike, alpha?: number): Array<[number, number]>
coefci(estimates: readonly number[] | Float64Array, se: readonly number[] | Float64Array, df?: number, alpha?: number): Array<[number, number]>
```

**See Also:** [`Residual`](../r-w/Residual.md) · [`addReplicates`](addReplicates.md) · [`addruns`](addruns.md) · [`doelabel`](doelabel.md) · [`effects`](effects.md) · [`effectsgraph`](effectsgraph.md) · [`randomize`](../r-w/randomize.md) · [`randomizeRunOrder`](../r-w/randomizeRunOrder.md)
<!-- END GENERATED -->

Two-sided confidence intervals of regression coefficients (MATLAB `coefci`).

## Details

- `coefci(model, alpha?)` reads a fitted model with `{ estimates, se, dfError? }`; `coefci(estimates, se, df?, alpha?)` takes the vectors directly, with infinite degrees of freedom giving the normal interval.

## Examples

### Basic Examples

```ts
coefci([2], [1], 3); // => [[-1.1824463052837082, 5.182446305283708]]
coefci([2], [1], Infinity); // => [[0.04003601545994617, 3.959963984540054]]
```

## See Also

[`Residual`](../r-w/Residual.md) computes the residuals behind the interval.
