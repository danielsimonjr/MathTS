# sum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/statistical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/statistical.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
sum(...args: unknown[]): unknown
sum(data: AxisReductionInput, options: AxisReduceOptions): unknown
sum(data: AxisReductionInput, axis: number, options: AxisReduceOptions): unknown
```

**See Also:** [`dot`](../a-l/dot.md) · [`fsum`](../a-l/fsum.md) · [`mean`](mean.md) · [`nanmean`](nanmean.md) · [`nanstd`](nanstd.md) · [`nanvariance`](nanvariance.md) · [`std`](std.md) · [`variance`](../t-v/variance.md)
<!-- END GENERATED -->

Sum values with pairwise summation.

## Details

- `sum(array)` uses pairwise summation, reducing rounding error compared with a naive loop.
- A dimension argument reduces along that axis; string flags and an options object select `omitnan`, `all`, `axis`, and `keepdims`.
- More than one argument sums the arguments; collections can be nested.

## Examples

### Basic Examples

```ts
sum([1, 2, 3]); // => 6
sum(1, 2, 3); // => 6
```

### Scope

```ts
sum([
  [1, 2],
  [3, 4],
]); // => 10
```

### Properties and Relations

```ts
sum(
  [
    [1, 2],
    [3, 4],
  ],
  0
); // => [4, 6]
```

## See Also

[`fsum`](../a-l/fsum.md), [`mean`](mean.md), [`add`](../a-l/add.md), and [`cumsum`](../../../functions/factories/a-c/cumsum.md).
