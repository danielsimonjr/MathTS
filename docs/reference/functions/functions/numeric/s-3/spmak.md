# spmak

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/bspline-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/bspline-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
spmak(knots: SplineVectorInput, coefs: SplineVectorInput | readonly (readonly number[])[]): BForm
spmak(knots: readonly [SplineVectorInput, SplineVectorInput], coefs: readonly (readonly number[])[]): BForm2D
spmak(knots: SplineVectorInput | readonly [SplineVectorInput, SplineVectorInput], coefs: SplineVectorInput | readonly (readonly number[])[]): BForm | BForm2D
```

**See Also:** [`Binterp`](../b-1/Binterp.md) · [`make_interp_spline`](../m/make_interp_spline.md) · [`spap2`](../s-2/spap2.md) · [`spapi`](../s-2/spapi.md) · [`spaps`](../s-2/spaps.md) · [`spcrv`](../s-2/spcrv.md) · [`splev`](../s-2/splev.md) · [`splrep`](splrep.md)
<!-- END GENERATED -->

B-form constructor from knots and coefficients (MATLAB `spmak`).

## Details

- `spmak(knots, coefs)` assembles the B-spline form: the knot vector (clamped endpoints allowed) and the coefficient vector or matrix in the `B` convention; `augknt`/`aptknt` upstream of the knots.
- The result `{ form, knots, coefs, number, order, dim }` is the object the `fn*` suite and the descriptor readers take.

## Examples

### Basic Examples

```ts
spmak([0, 0, 0, 1, 1, 1], [1, 2, 3]); // => { form: 'B-', knots: [0, 0, 0, 1, 1, 1], coefs: [1, 2, 3], number: 3, order: 3, dim: 1 }
```

## See Also

[`unmkpp`](../t-w/unmkpp.md) and [`fnbrk`](../f-2/fnbrk.md) read forms back, and [`brk2knt`](../b-1/brk2knt.md) expands the knots.
