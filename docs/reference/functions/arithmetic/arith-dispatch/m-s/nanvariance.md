# nanvariance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/statistical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/statistical.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
nanvariance(x: AxisReductionInput, options: NanReduceOptions): unknown
nanvariance(x: NanData, ddof?: number, dim?: number): number | number[]
```

**See Also:** [`dot`](../a-l/dot.md) · [`fsum`](../a-l/fsum.md) · [`mean`](mean.md) · [`nanmean`](nanmean.md) · [`nanstd`](nanstd.md) · [`std`](std.md) · [`sum`](sum.md) · [`variance`](../t-v/variance.md)
<!-- END GENERATED -->

Variance of values with `NaN` omitted.

## Details

- `nanvariance(x)` computes the sample variance after removing `NaN` values, with default `ddof = 1`.
- The options object accepts `ddof` and the axis options of `variance`.
- An all-`NaN` slice returns `NaN`.

## Examples

### Basic Examples

```ts
nanvariance([1, NaN, 3]); // => 2
```

### Scope

```ts
nanvariance(
  [
    [1, NaN],
    [3, 4],
  ],
  { ddof: 0, axis: 0 }
); // => [1, 0]
```

### Properties and Relations

```ts
nanvariance([1, NaN, 3], 0); // => 1
```

## See Also

[`variance`](../t-v/variance.md), [`nanstd`](nanstd.md), [`nanmean`](nanmean.md), and [`std`](std.md).
