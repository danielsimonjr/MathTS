# del2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/differentiation/gradient-nd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/differentiation/gradient-nd.ts)

**Surfaces:** functions export

**Usage**

```ts
del2(u: readonly number[] | Float64Array, spacing?: AxisSpacing): number[]
del2(u: NDNumericInput, ...spacings: (AxisSpacing | undefined)[]): NDNumericArray
del2(u: NDNumericInput, ...spacings: (AxisSpacing | undefined)[]): NDNumericArray
```

<!-- END GENERATED -->

Discrete Laplacian of an N-D array (MATLAB `del2`).

## Details

- `del2(u, ...)` returns the discrete Laplacian `(d^2u/dx^2 + ...) / (2 dim)` of the N-D array `u` under MATLAB spacing conventions: omitted for unit spacing, one scalar `h` for uniform spacing, or per-dimension spacings `hx, hy, ...` (for 2-D, `hx` counts along columns).
- Boundary entries use one-sided neighbors, as in MATLAB; the result matches the shape of `u`.
- The call accepts plain arrays, TypedArrays and matrix objects, and throws on a spacing count that mismatches the dimensions.

## Examples

### Basic Examples

```ts
del2([1, 3, 6, 10, 16, 18, 29]); // => [0.25, 0.25, 0.25, 0.5, -1, 2.25, 5.5]
```

A 2-D kernel spreads the bump outward:

```ts
del2([
  [1, 2, 1],
  [2, 4, 2],
  [1, 2, 1],
]); // => [[-1, -1.5, -1], [-1.5, -2, -1.5], [-1, -1.5, -1]]
```

## See Also

The finite-difference family [`differentiateHessian`](differentiateHessian.md) computes continuous-domain second derivatives, and `gradient-nd` builds the first derivatives of the same arrays.
