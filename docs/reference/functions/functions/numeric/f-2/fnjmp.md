# fnjmp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/fn-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/fn-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
fnjmp(f: SplineForm, x: number): number | number[]
fnjmp(f: SplineForm, x: SplineVectorInput): number[] | number[][]
fnjmp(f: SplineForm, x: number | SplineVectorInput): number | number[] | number[][]
```

**See Also:** [`fn2fm`](fn2fm.md) · [`fnbrk`](fnbrk.md) · [`fnchg`](fnchg.md) · [`fncmb`](fncmb.md) · [`fnder`](fnder.md) · [`fndir`](fndir.md) · [`fnint`](fnint.md) · [`fnmin`](fnmin.md)
<!-- END GENERATED -->

Right-minus-left value of a spline at a break (MATLAB `fnjmp`).

## Details

- `fnjmp(f, x)` returns the right-hand limit minus the left-hand limit of the form `f` at the site `x`, which is `0` wherever the spline is continuous — jumps of discontinuous spline constructions read directly.
- An array `x` returns one jump per site, in the shape of the input.

## Examples

### Basic Examples

A continuous interpolant jumps by 0 everywhere:

```ts
fnjmp(spline([0, 1, 2, 3], [0, 1, 4, 9]), 1); // => 0
```

## See Also

[`fnval`](fnval.md) evaluates the form inside its pieces.
