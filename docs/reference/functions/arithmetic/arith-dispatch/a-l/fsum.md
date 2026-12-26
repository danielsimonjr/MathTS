# fsum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/statistical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/statistical.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fsum(args_0: Float64Array<ArrayBufferLike>): number
fsum(...args: unknown[]): number
```

**See Also:** [`dot`](dot.md) · [`mean`](../m-s/mean.md) · [`nanmean`](../m-s/nanmean.md) · [`nanstd`](../m-s/nanstd.md) · [`nanvariance`](../m-s/nanvariance.md) · [`std`](../m-s/std.md) · [`sum`](../m-s/sum.md) · [`variance`](../t-v/variance.md)
<!-- END GENERATED -->

Accurately summed values using Neumaier compensation.

## Details

- `fsum(array)` tracks a correction for low-order bits lost to cancellation. The correction can itself round, so the result can still differ from the mathematical sum.
- `fsum([1e16, 1, -1e16])` is `1`, while pairwise `sum` returns `0`.
- `Float64Array` inputs are supported; the operation is opt-in because it costs more than `sum`.

## Examples

### Basic Examples

```ts
fsum([1e16, 1, -1e16]); // => 1
```

### Scope

```ts
fsum([0.1, 0.2, 0.3]); // => 0.6
```

### Properties and Relations

```ts
const terms = new Float64Array([1e16, 1, -1e16]);
sum(terms); // => 0
fsum(terms); // => 1
```

## See Also

[`sum`](../m-s/sum.md), [`mean`](../m-s/mean.md), and [`add`](add.md).
