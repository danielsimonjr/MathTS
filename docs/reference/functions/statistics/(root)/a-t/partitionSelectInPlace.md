# partitionSelectInPlace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/partition-select.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/partition-select.ts)

**Surfaces:** package root

**Usage**

```ts
partitionSelectInPlace(partitionSelect: unknown): (list: unknown[] | Matrix, k: number, compare: (a: unknown, b: unknown) => number) => unknown
```

<!-- END GENERATED -->

Reads the in-place selection that a `partitionSelect` implementation carries, so an internal caller can select twice in one buffer.

## Details

- Returns the selection the given `partitionSelect` marks as its own (the symbol key `mathts.partitionSelect.inPlace` of `createPartitionSelect`), else the function itself — a `partitionSelect` supplied by another host, which may select in place or not.
- Every public `partitionSelect` call works in a copy of the list; only this view of a list the caller owns skips the copy, which is what `median` and `quantileSeq` do for their two-pass selection (#1293).
- The returned callable takes `(list, k, compare)`; `compare` is required on the in-place route, exactly as on the public call.

## Examples

### Basic Examples

```ts
partitionSelectInPlace(partitionSelect)([5, 1, 10, 2], 1, compare); // => 2
partitionSelectInPlace((list, k, cmp) => list.slice().sort((a, b) => a - b)[k])(
  [5, 1, 10, 2],
  1,
  compare
); // => 2
```

## See Also

[`quantileOfUnsorted`](quantileOfUnsorted.md) is the same selection idea for a `Float64Array` quantile, and [`reduceExtreme`](reduceExtreme.md) is the single-extreme special case.
