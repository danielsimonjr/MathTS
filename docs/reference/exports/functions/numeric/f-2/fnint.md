# fnint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/fn-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/fn-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
fnint(f: SplineForm, value: number | SplineVectorInput = 0): PPForm | BForm | PPoly | BSpline | BPoly
```

**See Also:** [`fn2fm`](fn2fm.md) · [`fnbrk`](fnbrk.md) · [`fnchg`](fnchg.md) · [`fncmb`](fncmb.md) · [`fnder`](fnder.md) · [`fndir`](fndir.md) · [`fnjmp`](fnjmp.md) · [`fnmin`](fnmin.md)
<!-- END GENERATED -->

Integrate a spline form (MATLAB `fnint`).

## Details

- `fnint(f)` returns the spline form of the indefinite integral of `f`, starting at the first break, with one polynomial order more per piece.
- A second argument changes the integration start, so a definite integral is `fnval(fnint(f), b) - fnval(fnint(f), a)`.
- Integrating and differentiating round-trip to a form equal up to the constant.

## Examples

### Basic Examples

Integrate the quadratic interpolant of `x^2` and read the value at `3`:

```ts
const F = fnint(spline([0, 1, 2, 3], [0, 1, 4, 9]));
fnval(F, 3); // => 9
```

### Properties and Relations

Two thirds of the way to 3, the antiderivative sits at `x^3/3`:

```ts
fnval(fnint(spline([0, 1, 2, 3], [0, 1, 4, 9])), 2); // => 2.6666666666666665
```

## See Also

[`fnder`](fnder.md) differentiates, and [`fnval`](fnval.md) evaluates both directions.
