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

Calls a callback once for every row-major multi-index of the given extents.

## Details

- `forEachMultiIndex([2, 2], cb)` visits `[0, 0]`, `[0, 1]`, `[1, 0]`, `[1, 1]`: the last axis changes fastest, the row-major order of a rank-N dense layout.
- The callback receives a copy of the index array each time, so a collector that pushes indices sees independent arrays.
- Rank 0 (an empty `sizes`) calls the callback once with the empty index. This module has no imports, so the worker bundle loads it without pulling `core` or `parallel`.

## Examples

### Basic Examples

```ts
const seen = [];
forEachMultiIndex([2, 2], (idx) => seen.push(idx));
seen; // => [[0, 0], [0, 1], [1, 0], [1, 1]]
```

## See Also

[`tensordotRange`](tensordotRange.md) multiplies out the same index sets for the contraction kernel.
