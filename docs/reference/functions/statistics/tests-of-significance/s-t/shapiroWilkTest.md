# shapiroWilkTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/shapiro-wilk.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/shapiro-wilk.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function shapiroWilkTest(
  sampleInput: ScientificVector,
  opts?: NoBootstrap
): Promise<ShapiroWilkResult>;
function shapiroWilkTest(
  sampleInput: ScientificVector,
  opts?: BootstrapOptions
): Promise<ShapiroWilkResult | SWBootstrapResult>;
```

<!-- END GENERATED -->

Shapiro-Wilk test of normality with the simplified W statistic (sizes 3 to 5,000).

## Details

- From 4,096 values the coefficient dot product dispatches through the pool; the call is asynchronous and returns `{ statistic, pValue }`.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const r = await shapiroWilkTest([1, 2, 3, 4, 5]);
```

That sample gives the W statistic about 0.9868 with p about 0.967.

## See Also

[`rjtest`](../../matlab-two-sample/k-r/rjtest.md) correlates with the scores; [`andersonDarlingTest`](../a-p/andersonDarlingTest.md) weighs the tails.
