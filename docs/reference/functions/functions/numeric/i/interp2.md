# interp2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/grid-nd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/grid-nd.ts)

**Surfaces:** functions export

**Usage**

```ts
interp2(x: SplineVectorInput | readonly (readonly number[])[], y: SplineVectorInput | readonly (readonly number[])[], v: readonly (readonly number[])[], xq: number, yq: number, method?: Interp23Method, extrapval?: number): number
interp2(x: SplineVectorInput | readonly (readonly number[])[], y: SplineVectorInput | readonly (readonly number[])[], v: readonly (readonly number[])[], xq: SplineVectorInput, yq: SplineVectorInput, method?: Interp23Method, extrapval?: number):...
interp2(x: SplineVectorInput | readonly (readonly number[])[], y: SplineVectorInput | readonly (readonly number[])[], v: readonly (readonly number[])[], xq: readonly (readonly number[])[], yq: readonly (readonly number[])[], method?: Interp23Me...
interp2(x: SplineVectorInput | readonly (readonly number[])[], y: SplineVectorInput | readonly (readonly number[])[], v: readonly (readonly number[])[], xq: number | SplineVectorInput | readonly (readonly number[])[], yq: number | SplineVectorI...
```

**See Also:** [`interp3`](interp3.md)
<!-- END GENERATED -->

2-D gridded interpolation, MATLAB meshgrid convention (MATLAB `interp2`).

## Details

- `interp2(x, y, v, xq, yq, method?, extrapval?)` interpolates the value matrix `v` of shape `[ny, nx]` with `v[j][i] = f(x[i], y[j])` at the queries `(xq, yq)`; scalars give a number, paired vectors a pointwise list, matrices a matrix.
- Methods: `'linear'` (default), `'nearest'`, `'cubic'`, `'spline'` and `'makima'`; out-of-bounds queries fill with `extrapval` (default `NaN`) except `'spline'`/`'makima'`, which extrapolate when it is omitted.
- Both 1-D grid vectors and 2-D meshgrid matrices name the grid.

## Examples

### Basic Examples

The plane interpolation:

```ts
interp2(
  [0, 1, 2],
  [0, 1, 2],
  [
    [0, 1, 2],
    [1, 2, 3],
    [2, 3, 4],
  ],
  0.5,
  1.5
); // => 2
```

### Properties & Relations

Matrix queries keep the matrix shape:

```ts
interp2(
  [0, 1, 2],
  [0, 1, 2],
  [
    [0, 1, 2],
    [1, 2, 3],
    [2, 3, 4],
  ],
  [[0.5], [0.5]],
  [[0.5], [0.5]]
); // => [[1], [1]]
```

## See Also

[`interp3`](interp3.md) extends to a third axis, [`interpn`](interpn.md) to N, and [`griddatan`](../g-h/griddatan.md) to scattered points.
