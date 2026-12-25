# partitionSelect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-06.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-06.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
partitionSelect<T>(values: T[], index: number, compare?: "asc" | "desc" | ((a: T, b: T) => number)): T
partitionSelect(values: unknown, index: number, compare?: unknown): unknown
```

**See Also:** [`distance`](../d-h/distance.md) · [`dotPow`](../d-h/dotPow.md) · [`qr`](qr.md) · [`range`](range.md)
<!-- END GENERATED -->

Return the k-th smallest value of an array or one-dimensional matrix.

## Details

- `partitionSelect(x, k)` selects the value at 0-based rank `k` with a three-way quickselect; the selection **works on a copy**, so the input array keeps its order (mathjs reorders the input in place).
- `partitionSelect(x, k, 'desc')` ranks from the other end, and a comparator function replaces the default ordering; a non-integer or out-of-range `k` throws.
- An equal band resolves in one pass, so an array of repeated values still selects in linear expected time.

## Examples

### Basic Examples

```ts
partitionSelect([5, 10, 1], 1); // => 5
```

## See Also

[`sort`](../s-t/sort.md) orders the whole array, and the ranked extremes under `functions/statistics` read fixed ends instead of an arbitrary rank.
