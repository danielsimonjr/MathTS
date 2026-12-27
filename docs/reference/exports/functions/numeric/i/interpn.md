# interpn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/elementwise-and-fitting/interpn.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/elementwise-and-fitting/interpn.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
interpn(grids: NativeMatrixInput<readonly (readonly number[])[]>, values: NDArrayInput | VectorMatrix, query: readonly (readonly number[])[], options?: RegularGridInterpolatorOptions | RegularGridInterpolatorOptions["method"]): number[]
interpn(grids: NativeMatrixInput<readonly (readonly number[])[]>, values: NDArrayInput | VectorMatrix, query: VectorMatrix, options?: RegularGridInterpolatorOptions | RegularGridInterpolatorOptions["method"]): OutputMatrix
```

<!-- END GENERATED -->

Regular-grid N-D multilinear interpolation (SciPy `interpn`).

## Details

- `interpn(grids, values, query)` evaluates the multilinear interpolant of the values sampled on the strictly increasing grids — one coordinate array per dimension, the values nested that deep with `values[i][j] = f(grids[0][i], grids[1][j])` — at each query point.
- The estimate is exact for functions affine in each coordinate; a query outside the bounding box is an error, matching SciPy's `bounds_error = true`, and a fourth argument carries `RegularGridInterpolator` options.
- 1-D input reduces to ordinary linear interpolation; a WASM-accelerated linear path serves large grids.

## Examples

### Basic Examples

The affine plane, interpolated exactly:

```ts
const xs = [0, 1, 2];
const vals = xs.map((x) => xs.map((y) => x + y));
interpn([xs, xs], vals, [[0.5, 0.5]]); // => [1]
```

### Possible Issues

Out-of-bounds queries throw rather than extrapolate:

```ts
(() => {
  try {
    interpn(
      [
        [0, 1],
        [0, 1],
      ],
      [
        [0, 1],
        [1, 2],
      ],
      [[2, 2]]
    );
  } catch (e) {
    return e.message.includes('out of bounds');
  }
})(); // => true
```

## See Also

[`griddatan`](../g-h/griddatan.md) handles scattered points, [`interp2`](interp2.md) uses MATLAB indexing, and `RegularGridInterpolator` wraps the same engine.

---

Note: [`interp2`](interp2.md) and [`interp3`](interp3.md) pages sit in this bucket too; see their own files.
