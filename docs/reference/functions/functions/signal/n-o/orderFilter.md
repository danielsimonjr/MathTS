# orderFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/correlation/correlate-2d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/correlation/correlate-2d.ts)

**Surfaces:** functions export

**Usage**

```ts
orderFilter(a: readonly number[] | Float64Array, domain: readonly number[] | Float64Array, rank: number): number[]
orderFilter(a: readonly (readonly number[])[], domain: readonly (readonly number[])[], rank: number): number[][]
orderFilter(a: unknown, domain: unknown, rank: number): unknown
orderFilter(a: unknown, domain: unknown, rank: number): unknown
```

**See Also:** [`correlate2d`](../c-2/correlate2d.md) · [`correlationLags`](../c-2/correlationLags.md) · [`sepfir2d`](../s-1/sepfir2d.md)
<!-- END GENERATED -->

Order-statistic filter of an N-D array.

## Details

- `orderFilter(a, domain, rank)` selects from each neighborhood, under the nonzero elements of `domain` centered on the output element, element number `rank` of the sorted values (from the end when `rank` is negative), matching `scipy.signal.order_filter`.
- `domain` must have as many dimensions as `a` and an odd size in each; a rank outside `[-count, count - 1]` throws.
- Values outside the array are 0.

## Examples

### Basic Examples

```ts
orderFilter([4, 1, 3], [1, 1, 1], 1); // => [1, 3, 1]
```

## See Also

[`sepfir2d`](../s-1/sepfir2d.md) applies a linear filter instead.
