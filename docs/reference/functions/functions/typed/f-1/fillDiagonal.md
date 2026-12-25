# fillDiagonal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/selection.ts)

**Surfaces:** functions export

**Usage**

```ts
fillDiagonal(a: ArrayOpsInput, value: ArrayOpsInput, wrap = false): NestedValues<unknown>
```

**See Also:** [`applyAlongAxis`](../a-1/applyAlongAxis.md) · [`applyOverAxes`](../a-1/applyOverAxes.md) · [`argwhere`](../a-1/argwhere.md) · [`arrayExtract`](../a-1/arrayExtract.md) · [`arrayPiecewise`](../a-2/arrayPiecewise.md) · [`arrayPlace`](../a-2/arrayPlace.md) · [`compress`](../c-3/compress.md) · [`flatnonzero`](flatnonzero.md)
<!-- END GENERATED -->

Fill the diagonal of an at-least-2-D array in place (a fresh array is returned).

## Details

- `a` — Array input.
- `val` — Value (or values cycled) onto the diagonal.

## Examples

### Basic Examples

`fillDiagonal([[0, 0], [0, 0]], 9)` gives `[[9, 0], [0, 9]]`.

```ts
fillDiagonal(
  [
    [0, 0],
    [0, 0],
  ],
  9
); // => [[9, 0], [0, 9]]
```

## See Also

[`diagIndices`](../d-1/diagIndices.md) gives the coordinates.
