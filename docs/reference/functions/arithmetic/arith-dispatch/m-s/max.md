# max

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/comparison.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/comparison.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
max(data: Float64Array): number
max(data: Float64Array, flag: string): number
max(data: Float64Array, opts: StatReduceOptions): number | ExtremumIndexResult
max<T extends ExtremumScalar>(first: T, ...rest: T[]): T
max<T extends ExtremumScalar>(data: readonly T[] | readonly (readonly T[])[]): T
max<T extends ExtremumScalar>(data: readonly (readonly T[])[], axis: number): T[]
max(data: readonly number[] | readonly (readonly number[])[], flagOrOpts: string | StatReduceOptions): number | number[] | ExtremumIndexResult
max(data: readonly number[] | readonly (readonly number[])[], dimOrFlag: number | string, flagOrOpts: string | StatReduceOptions): number | number[] | ExtremumIndexResult
max(...args: unknown[]): unknown
max(data: AxisReductionInput, options: AxisReduceOptions): unknown
max(data: AxisReductionInput, axis: number, options: AxisReduceOptions): unknown
```

**Aliases:** `amax`

**See Also:** [`compare`](../a-l/compare.md) · [`equal`](../a-l/equal.md) · [`larger`](../a-l/larger.md) · [`largerEq`](../a-l/largerEq.md) · [`min`](min.md) · [`smaller`](smaller.md) · [`smallerEq`](smallerEq.md)
<!-- END GENERATED -->

Maximum of values, array elements, or an axis reduction.

## Details

- `max(a, b, ...)` returns the largest argument; `max(array)` reduces all elements.
- A dimension argument reduces along that axis; an options object supports `axis`, `keepdims`, `skipNaN`, and `returnIndex`.
- An empty array returns `-Infinity`; a `NaN` element propagates unless `skipNaN` is set.

## Examples

### Basic Examples

```ts
max(3, 1, 2); // => 3
max([3, 1, 2]); // => 3
```

### Scope

```ts
max(
  [
    [1, 5],
    [4, 2],
  ],
  1
); // => [5, 4]
```

### Properties and Relations

```ts
max([5, 1, 4]); // => 5
```

## See Also

[`min`](min.md), [`mean`](mean.md), [`median`](../../../statistics/api-bindings/b-s/median.md), and [`argmax`](../../../functions/typed/a-1/argmax.md).
