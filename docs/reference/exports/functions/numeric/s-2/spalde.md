# spalde

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/dierckx-splines/spline-calculus.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/dierckx-splines/spline-calculus.ts)

**Surfaces:** functions export

**Usage**

```ts
spalde(x: number, tck: TckInput): number[]
spalde(x: SplineVectorInput, tck: TckInput): number[][]
spalde(x: number | SplineVectorInput, tck: CurveTckInput): number[] | number[][] | number[][][]
spalde(x: number | SplineVectorInput, tck: CurveTckInput): number[] | number[][] | number[][][]
```

**See Also:** [`splantider`](splantider.md) · [`splder`](splder.md) · [`splinsert`](splinsert.md) · [`splint`](splint.md) · [`sproot`](../s-3/sproot.md)
<!-- END GENERATED -->

All derivatives of a spline at one or more points (SciPy `spalde`).

## Details

- `spalde(x, tck)` returns `[S(x), S'(x), ..., S^(k)(x)]` for the B-spline tuple — one such list per point when `x` is an array; a curve spline answers one list per coordinate.
- The query points must sit inside the base interval `[t[k], t[n]]`.

## Examples

### Basic Examples

The quadratic step spline's value, slope and curvature at the midpoint:

```ts
spalde(0.5, { t: [0, 0, 0, 1, 1, 1], c: [0, 0, 1], k: 2 }); // => [0.25, 1, 2]
```

## See Also

[`fntlr`](../f-2/fntlr.md) is the MATLAB-named variant, and [`splev`](splev.md) evaluates values and single derivatives.
