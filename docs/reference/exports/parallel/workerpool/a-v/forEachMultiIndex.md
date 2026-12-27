# forEachMultiIndex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/numeric-kernels/multi-index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/numeric-kernels/multi-index.ts)

**Surfaces:** package root

**Usage**

```ts
forEachMultiIndex(sizes: readonly number[], cb: (idx: number[]) => void): void
```

<!-- END GENERATED -->

Calls a visitor once for every row-major multi-index of a shape.

## Details

- `forEachMultiIndex(sizes, cb)` walks the row-major order of the shape `sizes`: for a rank-2 shape the index of the last axis advances first, and the index of the first axis carries once per full row.
- Rank 0 (an empty `sizes`) calls `cb([])` exactly once — a scalar has one cell.
- The callback receives a copy of the index at each call, so a callback that keeps references sees snapshots, not mutated arrays.
- The module imports nothing, so the worker bundle can load it without pulling another package.

## Examples

### Basic Examples

```ts
const seen = [];
forEachMultiIndex([2, 2], (idx) => seen.push(idx));
seen; // => [[0, 0], [0, 1], [1, 0], [1, 1]]
```

Rank 0 has one cell:

```ts
const scalar = [];
forEachMultiIndex([], (idx) => scalar.push(idx));
scalar; // => [[]]
```

## See Also

[`tensordotRange`](tensordotRange.md) uses the same walk over the contracted axes of a tensor contraction.
