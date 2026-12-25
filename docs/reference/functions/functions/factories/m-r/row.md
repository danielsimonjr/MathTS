# row

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-13.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-13.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
row<T>(value: readonly (readonly T[])[], index: number): T[][]
row(value: BridgeMatrix, index: number): BridgeMatrix
row(value: unknown, index: number): unknown[] | BridgeMatrix
```

**See Also:** [`column`](../a-c/column.md) · [`cross`](../a-c/cross.md) · [`csChol`](../a-c/csChol.md) · [`csLu`](../a-c/csLu.md) · [`csSpsolve`](../a-c/csSpsolve.md) · [`diff`](../d-h/diff.md) · [`freqz`](../d-h/freqz.md) · [`indexFn`](../i-l/indexFn.md)
<!-- END GENERATED -->

Extract one row of a two-dimensional array or matrix.

## Details

- `row(value, index)` returns row `index`: an array input gives an array of the row's entries, and a matrix input gives a one-row matrix.
- The index must lie inside the row count; an out-of-range index throws, as does an input that is not two-dimensional.

## Examples

### Basic Examples

```ts
row(
  [
    [1, 2],
    [3, 4],
  ],
  1
); // => [[3,4]]
```

## See Also

[`column`](../a-c/column.md) is the column-wise twin, and [`subset`](../s-t/subset.md) is the general accessor.
