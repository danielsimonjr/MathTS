# nanmean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/statistical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/statistical.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
nanmean(x: AxisReductionInput, options: NanReduceOptions): unknown
nanmean(x: AxisReductionInput, dim: number, options: NanReduceOptions): unknown
nanmean(x: NanData, dim?: number): number | number[]
```

**See Also:** [`dot`](../a-l/dot.md) · [`fsum`](../a-l/fsum.md) · [`mean`](mean.md) · [`nanstd`](nanstd.md) · [`nanvariance`](nanvariance.md) · [`std`](std.md) · [`sum`](sum.md) · [`variance`](../t-v/variance.md)
<!-- END GENERATED -->

Mean of values with `NaN` omitted.

## Details

- `nanmean(x)` computes the mean after removing `NaN` values.
- A `dim` argument reduces along that axis; the options object supports the axis options of `mean`.
- An all-`NaN` slice returns `NaN`.

## Examples

### Basic Examples

```ts
nanmean([1, NaN, 3]); // => 2
```

### Scope

```ts
nanmean(
  [
    [1, NaN],
    [3, 4],
  ],
  0
); // => [2, 4]
```

### Properties and Relations

```ts
nanmean([NaN, NaN]); // => NaN
```

## See Also

[`mean`](mean.md), [`nanvariance`](nanvariance.md), [`nanstd`](nanstd.md), and [`nansum`](../../../functions/typed/n-1/nansum.md).
