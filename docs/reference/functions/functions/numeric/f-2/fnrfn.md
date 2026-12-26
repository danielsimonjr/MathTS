# fnrfn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/fn-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/fn-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
fnrfn(f: SplineForm, add: number | SplineVectorInput): PPForm | PPoly | BForm | BSpline
```

**See Also:** [`fn2fm`](fn2fm.md) · [`fnbrk`](fnbrk.md) · [`fnchg`](fnchg.md) · [`fncmb`](fncmb.md) · [`fnder`](fnder.md) · [`fndir`](fndir.md) · [`fnint`](fnint.md) · [`fnjmp`](fnjmp.md)
<!-- END GENERATED -->

Refine a spline by inserting breaks or knots (MATLAB `fnrfn`).

## Details

- `fnrfn(f, add)` re-renders the spline `f` with the added break sites (or knots) merged in, without changing the represented function; a `pp` form gains pieces, a `B` form gains coefficients.
- The added sites outside the existing range extend the domain, and duplicates are ignored.

## Examples

### Basic Examples

Split both intervals at their midpoints, same function, more pieces:

```ts
fnrfn(csapi([0, 1, 2], [0, 1, 4]), [0.5, 1.5]).breaks; // => [0, 0.5, 1, 1.5, 2]
```

### Properties and Relations

Refinement keeps the values exact:

```ts
fnval(fnrfn(csapi([0, 1, 2], [0, 1, 4]), [0.5, 1.5]), 0.75); // => 0.5625
fnval(csapi([0, 1, 2], [0, 1, 4]), 0.75); // => 0.5625
```

## See Also

[`fnbrk`](fnbrk.md) reads the refined breaks, and [`fn2fm`](fn2fm.md) moves between representations.
