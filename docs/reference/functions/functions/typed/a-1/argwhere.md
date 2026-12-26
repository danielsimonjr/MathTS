# argwhere

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/selection.ts)

**Surfaces:** functions export

**Usage**

```ts
argwhere(a: ArrayOpsInput): number[][]
```

**See Also:** [`applyAlongAxis`](applyAlongAxis.md) · [`applyOverAxes`](applyOverAxes.md) · [`arrayExtract`](arrayExtract.md) · [`arrayPiecewise`](../a-2/arrayPiecewise.md) · [`arrayPlace`](../a-2/arrayPlace.md) · [`compress`](../c-3/compress.md) · [`fillDiagonal`](../f-1/fillDiagonal.md) · [`flatnonzero`](../f-1/flatnonzero.md)
<!-- END GENERATED -->

Return the coordinates of truthy elements in row-major order.

## Details

- Each output row holds one zero-based index per input axis. A matrix therefore gives pairs of row and column indices. A vector gives rows of length one.

## Examples

### Basic Examples

```ts
argwhere([
  [0, 1],
  [2, 0],
]); // => [[0, 1], [1, 0]]
```

### Scope

A scalar has no axes, so a truthy scalar produces a single empty coordinate.

```ts
argwhere(5); // => [[]]
argwhere(0); // => []
```

## See Also

[`nonzero`](../n-1/nonzero.md) gives per-axis index arrays.
