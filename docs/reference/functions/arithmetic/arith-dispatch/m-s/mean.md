# mean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/statistical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/statistical.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
mean(a: number[] | number[][]): number
mean(a: number[] | number[][], b: string): number
mean(a: number[] | number[][], b: string, c: string): number
mean(a: number[] | number[][], b: StatReduceOptions): number | number[]
mean(a: number[] | number[][], b: number | BigNumber): number | number[]
mean(a: number[] | number[][], b: number | BigNumber, c: string): number | number[]
mean(a: number[] | number[][], b: number | BigNumber, c: StatReduceOptions): number | number[]
mean(a: NumberTypedArray): number
```

**See Also:** [`dot`](../a-l/dot.md) · [`fsum`](../a-l/fsum.md) · [`nanmean`](nanmean.md) · [`nanstd`](nanstd.md) · [`nanvariance`](nanvariance.md) · [`std`](std.md) · [`sum`](sum.md) · [`variance`](../t-v/variance.md)
<!-- END GENERATED -->

Arithmetic mean of values.

## Details

- `mean(array)` returns the pairwise-summed mean; an empty array returns `NaN`.
- A dimension argument reduces along that axis; string flags and an options object select `omitnan`, `axis`, `keepdims`, `weights`, and `dtype`.
- More than one argument computes the mean of the arguments.

## Examples

### Basic Examples

```ts
mean([1, 2, 3]); // => 2
mean([1, 2, 3, 4]); // => 2.5
```

### Scope

```ts
mean(
  [
    [1, 2],
    [3, 4],
  ],
  0
); // => [2, 3]
```

### Properties & Relations

```ts
mean([1, 2, 3], 'omitnan'); // => 2
```

## See Also

[`sum`](sum.md), [`median`](../../../statistics/api-bindings/b-s/median.md), [`variance`](../t-v/variance.md), and [`std`](std.md).
