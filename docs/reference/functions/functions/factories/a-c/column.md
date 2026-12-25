# column

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-13.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-13.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
column<T>(value: readonly (readonly T[])[], index: number): T[][]
column(value: BridgeMatrix, index: number): BridgeMatrix
column(value: unknown, index: number): unknown[] | BridgeMatrix
```

**See Also:** [`cross`](cross.md) · [`csChol`](csChol.md) · [`csLu`](csLu.md) · [`csSpsolve`](csSpsolve.md) · [`diff`](../d-h/diff.md) · [`freqz`](../d-h/freqz.md) · [`indexFn`](../i-l/indexFn.md) · [`intersect`](../i-l/intersect.md)

<!-- END GENERATED -->

Extract one column of a two-dimensional array or matrix.

## Details

- `column(value, index)` returns column `index` as a column vector: an array input gives an array of one-element rows, and a matrix input gives a matrix of the same family.
- The index must lie inside the column count; an out-of-range index throws, as does an input that is not two-dimensional.

## Examples

### Basic Examples

```ts
column(
  [
    [1, 2],
    [3, 4],
    [5, 6],
  ],
  0
); // => [[1],[3],[5]]
column(
  matrix([
    [1, 2],
    [3, 4],
  ]),
  1
).toArray(); // => [[2],[4]]
```

## See Also

[`row`](../m-r/row.md) is the row-wise twin, and [`subset`](../s-t/subset.md) is the general accessor.
