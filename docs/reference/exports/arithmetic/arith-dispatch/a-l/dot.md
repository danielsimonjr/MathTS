# dot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/statistical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/statistical.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
dot(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): number
dot(...args: unknown[]): unknown
```

**See Also:** [`fsum`](fsum.md) · [`mean`](../m-s/mean.md) · [`nanmean`](../m-s/nanmean.md) · [`nanstd`](../m-s/nanstd.md) · [`nanvariance`](../m-s/nanvariance.md) · [`std`](../m-s/std.md) · [`sum`](../m-s/sum.md) · [`variance`](../t-v/variance.md)
<!-- END GENERATED -->

Dot product of two vectors.

## Details

- `dot(a, b)` returns the pairwise-summed scalar product of two equal-length vectors.
- `Float64Array`, array, and matrix inputs are supported.
- Vectors of unequal length throw `RangeError`; empty vectors throw `RangeError`.

## Examples

### Basic Examples

```ts
dot([1, 2, 3], [4, 5, 6]); // => 32
```

### Scope

```ts
dot([1, 2], [3, 4]); // => 11
```

### Properties and Relations

```ts
dot([1, 0], [0, 1]); // => 0
```

## See Also

[`multiply`](../m-s/multiply.md), [`outer`](../m-s/outer.md), [`norm`](../m-s/norm.md), and [`sum`](../m-s/sum.md).
