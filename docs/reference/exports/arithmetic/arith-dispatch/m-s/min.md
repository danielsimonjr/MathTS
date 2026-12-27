# min

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/comparison.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/comparison.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
min(data: Float64Array): number
min(data: Float64Array, flag: string): number
min(data: Float64Array, opts: StatReduceOptions): number | ExtremumIndexResult
min<T extends ExtremumScalar>(first: T, ...rest: T[]): T
min<T extends ExtremumScalar>(data: readonly T[] | readonly (readonly T[])[]): T
min<T extends ExtremumScalar>(data: readonly (readonly T[])[], axis: number): T[]
min(data: readonly number[] | readonly (readonly number[])[], flagOrOpts: string | StatReduceOptions): number | number[] | ExtremumIndexResult
min(data: readonly number[] | readonly (readonly number[])[], dimOrFlag: number | string, flagOrOpts: string | StatReduceOptions): number | number[] | ExtremumIndexResult
min(...args: unknown[]): unknown
min(data: AxisReductionInput, options: AxisReduceOptions): unknown
min(data: AxisReductionInput, axis: number, options: AxisReduceOptions): unknown
```

**Aliases:** `amin`

**See Also:** [`compare`](../a-l/compare.md) · [`equal`](../a-l/equal.md) · [`larger`](../a-l/larger.md) · [`largerEq`](../a-l/largerEq.md) · [`max`](max.md) · [`smaller`](smaller.md) · [`smallerEq`](smallerEq.md)
<!-- END GENERATED -->

Minimum of values, array elements, or an axis reduction.

## Details

- `min(a, b, ...)` returns the smallest argument; `min(array)` reduces all elements.
- A dimension argument reduces along that axis; an options object supports `axis`, `keepdims`, `skipNaN`, and `returnIndex`.
- An empty array returns `Infinity`; a `NaN` element propagates unless `skipNaN` is set.

## Examples

### Basic Examples

```ts
min(3, 1, 2); // => 1
min([3, 1, 2]); // => 1
```

### Scope

```ts
min(
  [
    [1, 5],
    [4, 2],
  ],
  0
); // => [1, 2]
```

### Properties and Relations

```ts
min([5, 1, 4]); // => 1
```

## See Also

[`max`](max.md), [`mean`](mean.md), [`median`](../../../statistics/api-bindings/b-s/median.md), and [`argmin`](../../../functions/typed/a-1/argmin.md).
