# flatnonzero

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/selection.ts)

**Surfaces:** functions export

**Usage**

```ts
flatnonzero(a: ArrayOpsInput): number[]
```

**See Also:** [`applyAlongAxis`](../a-1/applyAlongAxis.md) · [`applyOverAxes`](../a-1/applyOverAxes.md) · [`argwhere`](../a-1/argwhere.md) · [`arrayExtract`](../a-1/arrayExtract.md) · [`arrayPiecewise`](../a-2/arrayPiecewise.md) · [`arrayPlace`](../a-2/arrayPlace.md) · [`compress`](../c-3/compress.md) · [`fillDiagonal`](fillDiagonal.md)
<!-- END GENERATED -->

Flat indices of the truthy elements (`numpy.flatnonzero`).

## Details

- `a` — Array input.

## Examples

### Basic Examples

```ts
flatnonzero([
  [0, 1],
  [2, 0],
]); // => [1, 2]
```

## See Also

[[`nonzero`](../n-1/nonzero.md)](../n-1/nonzero.md) splits per axis.
