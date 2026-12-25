# arrayPiecewise

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/selection.ts)

**Surfaces:** functions export

**Usage**

```ts
arrayPiecewise<T = number>(x: ArrayOpsInput, conditions: readonly ArrayOpsInput[], branches: readonly ArrayPiecewiseBranch<T>[]): NestedValues<unknown>
```

**See Also:** [`applyAlongAxis`](../a-1/applyAlongAxis.md) · [`applyOverAxes`](../a-1/applyOverAxes.md) · [`argwhere`](../a-1/argwhere.md) · [`arrayExtract`](../a-1/arrayExtract.md) · [`arrayPlace`](arrayPlace.md) · [`compress`](../c-3/compress.md) · [`fillDiagonal`](../f-1/fillDiagonal.md) · [`flatnonzero`](../f-1/flatnonzero.md)
<!-- END GENERATED -->

Evaluate a function defined by cases (`numpy.piecewise`).

## Details

- `x` — Data array.
- `conditions` — One condition (or condition list) per branch, with the shape of `x`; the first true condition wins.
- `branches` — A constant or a function receiving the selected elements; elements matching no branch give 0.

## Examples

### Basic Examples

```ts
arrayPiecewise(
  [-1, 0, 1],
  [
    [true, false, false],
    [false, false, true],
  ],
  [0, (vals) => vals[0] * vals[0]]
); // => [0, 0, 1]
```

## See Also

[[`where`](../w-z/where.md)](../w-z/where.md) is the two-way selection.
