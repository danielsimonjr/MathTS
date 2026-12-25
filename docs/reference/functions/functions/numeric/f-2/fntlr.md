# fntlr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/fn-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/fn-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
fntlr(f: SplineForm, dorder: number, x: number): number[]
fntlr(f: SplineForm, dorder: number, x: SplineVectorInput): number[][]
fntlr(f: SplineForm, dorder: number, x: number | SplineVectorInput): number[] | number[][]
```

**See Also:** [`fn2fm`](fn2fm.md) · [`fnbrk`](fnbrk.md) · [`fnchg`](fnchg.md) · [`fncmb`](fncmb.md) · [`fnder`](fnder.md) · [`fndir`](fndir.md) · [`fnint`](fnint.md) · [`fnjmp`](fnjmp.md)
<!-- END GENERATED -->

Taylor coefficients of a spline at a point (MATLAB `fntlr`).

## Details

- `fntlr(f, dorder, x)` returns the derivatives of the spline `f` at `x` up to order `dorder`, packed as the Taylor block `[f(x), f'(x), ..., f^(dorder)(x)]` scaled the MATLAB way; an array `x` gives one row per site.
- For vector-valued forms the block is a matrix whose row per order lists the component derivatives.

## Examples

### Basic Examples

Value and first two derivative estimates at the midpoint of the first interval:

```ts
fntlr(spline([0, 1, 2, 3], [0, 1, 4, 9]), 2, 0.5); // => [0.25, 1]
```

## See Also

[`fnder`](fnder.md) builds one derivative as a form, and [`fnval`](fnval.md) evaluates it.
