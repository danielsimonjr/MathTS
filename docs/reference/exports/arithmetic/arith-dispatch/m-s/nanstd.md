# nanstd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/statistical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/statistical.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
nanstd(x: AxisReductionInput, options: NanReduceOptions): unknown
nanstd(x: NanData, ddof?: number, dim?: number): number | number[]
```

**See Also:** [`dot`](../a-l/dot.md) · [`fsum`](../a-l/fsum.md) · [`mean`](mean.md) · [`nanmean`](nanmean.md) · [`nanvariance`](nanvariance.md) · [`std`](std.md) · [`sum`](sum.md) · [`variance`](../t-v/variance.md)
<!-- END GENERATED -->

Standard deviation of values with `NaN` omitted.

## Details

- `nanstd(x)` computes the sample standard deviation after removing `NaN` values, with default `ddof = 1`.
- The options object accepts `ddof` and the axis options of `std`.
- An all-`NaN` slice returns `NaN`.

## Examples

### Basic Examples

```ts
nanstd([1, NaN, 3]); // => 1.4142135623730951
```

### Scope

```ts
nanstd(
  [
    [1, NaN],
    [3, 4],
  ],
  { ddof: 0, axis: 0 }
); // => [1, 0]
```

### Properties and Relations

```ts
nanstd([1, NaN, 3], 0); // => 1
```

## See Also

[`std`](std.md), [`nanvariance`](nanvariance.md), [`nanmean`](nanmean.md), and [`variance`](../t-v/variance.md).
