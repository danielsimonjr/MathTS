# griddatan

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/scattered-nd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/scattered-nd.ts)

**Surfaces:** functions export

**Usage**

```ts
griddatan(x: readonly (readonly number[])[], v: SplineVectorInput, xq: readonly (readonly number[])[], method?: GriddatanMethod): number[]
griddatan(x: readonly (readonly number[])[], v: SplineVectorInput, xq: SplineVectorInput, method?: GriddatanMethod): number
griddatan(x: readonly (readonly number[])[], v: SplineVectorInput, xq: readonly (readonly number[])[] | SplineVectorInput, method: GriddatanMethod = 'linear'): number | number[]
```

<!-- END GENERATED -->

Scattered N-D data interpolation (MATLAB `griddatan`).

## Details

- `griddatan(x, v, xq, method?)` interpolates the values `v` given on the scattered points `x` (one point per row) at the query points `xq`, one coordinate row per query; a single row means one point.
- `'linear'` (default) interpolates barycentrically inside the Delaunay triangulation, `NaN` outside the convex hull; `'nearest'` takes the closest sample instead.
- The result holds one value per query point.

## Examples

### Basic Examples

Linear interpolation in the unit tetrahedron at its centroid:

```ts
griddatan(
  [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  [0, 1, 2, 3],
  [[0.25, 0.25, 0.25]]
); // => [1.5]
```

Nearest takes one of the four corners:

```ts
griddatan(
  [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ],
  [0, 1, 1, 2],
  [[0.5, 0.5]],
  'nearest'
); // => [0]
```

## See Also

[`Bicubic2D`](../b-1/Bicubic2D.md) interpolates gridded data with a bicubic, [`interpn`](../i/interpn.md) works on rectangular grids, and [`interpft`](../i/interpft.md) uses the Fourier basis.
