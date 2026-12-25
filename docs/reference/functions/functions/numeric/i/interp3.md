# interp3

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/grid-nd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/grid-nd.ts)

**Surfaces:** functions export

**Usage**

```ts
interp3(x: SplineVectorInput, y: SplineVectorInput, z: SplineVectorInput, v: readonly (readonly (readonly number[])[])[], xq: number, yq: number, zq: number, method?: Interp23Method, extrapval?: number): number
interp3(x: SplineVectorInput, y: SplineVectorInput, z: SplineVectorInput, v: readonly (readonly (readonly number[])[])[], xq: SplineVectorInput, yq: SplineVectorInput, zq: SplineVectorInput, method?: Interp23Method, extrapval?: number): number[]
interp3(x: SplineVectorInput, y: SplineVectorInput, z: SplineVectorInput, v: readonly (readonly (readonly number[])[])[], xq: number | SplineVectorInput, yq: number | SplineVectorInput, zq: number | SplineVectorInput, method: Interp23Method = '...
```

**See Also:** [`interp2`](interp2.md)
<!-- END GENERATED -->

3-D gridded interpolation (MATLAB `interp3`).

## Details

- `interp3(x, y, z, v, xq, yq, zq, method?, extrapval?)` interpolates the 3-D value array `v`, shape `[ny, nx, nz]` under the meshgrid convention, at the paired query coordinates with the same five methods as `interp2`.
- Scalar queries return a number; paired 1-D vectors return one value per pair, in the same shape.

## Examples

### Basic Examples

The affine field `f(x, y, z) = x + 2y + 3z` interpolates exactly:

```ts
const v = [
  [
    [0, 3],
    [1, 4],
  ],
  [
    [2, 5],
    [3, 6],
  ],
];
interp3([0, 1], [0, 1], [0, 1], v, 0.5, 0.5, 0.5); // => 3
```

## See Also

[`interp2`](interp2.md) is the 2-D form, [`interpn`](interpn.md) the N-D generalization.
