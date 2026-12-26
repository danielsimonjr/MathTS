# excludedata

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/data-screening.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/data-screening.ts)

**Surfaces:** functions export

**Usage**

```ts
excludedata(x: SplineVectorInput, y: SplineVectorInput, rule: ExcludeRule): boolean[]
```

**See Also:** [`Grubbs`](../g-h/Grubbs.md) · [`GrubbsClassic`](../g-h/GrubbsClassic.md) · [`ThreeSigma`](../t-w/ThreeSigma.md) · [`filterNaN`](../f-1/filterNaN.md) · [`localmax`](../l-1/localmax.md) · [`localmin`](../l-1/localmin.md) · [`markNaN`](../m/markNaN.md) · [`matchNaN`](../m/matchNaN.md)
<!-- END GENERATED -->

Mark points to leave out of a fit (MATLAB `excludedata`).

## Details

- `excludedata(x, y, rule)` returns a mask with `true` for each excluded point, shaped for the `exclude` option of `fitCurve`; one rule per call: `{ box: [xmin, xmax, ymin, ymax] }`, `{ domain: [xmin, xmax] }`, `{ range: [ymin, ymax] }` or `{ indices: [...] }` (zero-based).
- The box, domain and range rules keep what is inside their rectangle or interval; `indices` excludes exactly the listed points.
- Surface data passes the same rules on the flattened column-major point lists.

## Examples

### Basic Examples

Exclude values outside the band `[0, 10]`:

```ts
excludedata([1, 2, 3], [5, 50, 6], { range: [0, 10] }); // => [false, true, false]
```

Exclude by zero-based index:

```ts
excludedata([1, 2, 3, 4], [1, 4, 9, 16], { indices: [3] }); // => [false, false, false, true]
```

## See Also

[`fitCurve`](../f-1/fitCurve.md) consumes the mask, and [`LeastSquaresFit`](../l-1/LeastSquaresFit.md) weights points to the same end.
