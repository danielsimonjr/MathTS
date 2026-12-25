# arrayExtract

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/selection.ts)

**Surfaces:** functions export

**Usage**

```ts
arrayExtract(condition: ArrayOpsInput, a: ArrayOpsInput): unknown[]
```

**See Also:** [`applyAlongAxis`](applyAlongAxis.md) · [`applyOverAxes`](applyOverAxes.md) · [`argwhere`](argwhere.md) · [`arrayPiecewise`](../a-2/arrayPiecewise.md) · [`arrayPlace`](../a-2/arrayPlace.md) · [`compress`](../c-3/compress.md) · [`fillDiagonal`](../f-1/fillDiagonal.md) · [`flatnonzero`](../f-1/flatnonzero.md)
<!-- END GENERATED -->

Elements of `a` where a condition is true, as a flat array (`numpy.extract`).

## Details

- `condition` — Truth mask with the shape of `a`.
- `a` — Array input; the flat compression of the flat arrays.

## Examples

### Basic Examples

```ts
arrayExtract(
  [
    [true, false],
    [false, true],
  ],
  [
    [1, 2],
    [3, 4],
  ]
); // => [1, 4]
```

## See Also

[[`compress`](../c-3/compress.md)](../c-3/compress.md) keeps slices, [[`flatnonzero`](../f-1/flatnonzero.md)](../f-1/flatnonzero.md) gives indices.
