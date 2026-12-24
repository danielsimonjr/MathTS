# gompertzMakehamDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/parametric-families/lifetime-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/parametric-families/lifetime-families.ts)

**Surfaces:** functions export

**Usage**

```ts
gompertzMakehamDist(lambda: number, xi: number, makeham?: number, slope?: number): Distribution
```

**See Also:** [`birnbaumSaundersDist`](../a-b/birnbaumSaundersDist.md) · [`burrDist`](../a-b/burrDist.md) · [`erlangDist`](../e-f/erlangDist.md) · [`inverseGammaDist`](../h-j/inverseGammaDist.md)
<!-- END GENERATED -->

Gompertz–Makeham distribution of lifetimes.

## Details

- The ageing rate `lambda` and frailty `xi` must be positive; `makeham` and `slope` non-negative.
- The hazard is `lambda xi exp(lambda x) + makeham + slope x`.
- With `makeham = slope = 0` it is the Gompertz law with survival `exp(-xi (exp(lambda x) - 1))`.

## Examples

### Basic Examples

```ts
gompertzMakehamDist(1, 1).sf(1); // => 0.17937407873401723
```

## See Also

[`weibullDist`](../w-z/weibullDist.md), [`exponentialDist`](../e-f/exponentialDist.md), [`shiftedGompertzDist`](../s/shiftedGompertzDist.md), and [`lindleyDist`](../k-l/lindleyDist.md).
