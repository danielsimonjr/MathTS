# fnval

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/fn-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/fn-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
fnval(f: SplineForm, x: | number | SplineVectorInput | readonly [number, number] | readonly [SplineVectorInput, SplineVectorInput] | readonly (readonly number[])[]): number | number[] | number[][]
```

**See Also:** [`fn2fm`](fn2fm.md) · [`fnbrk`](fnbrk.md) · [`fnchg`](fnchg.md) · [`fncmb`](fncmb.md) · [`fnder`](fnder.md) · [`fndir`](fndir.md) · [`fnint`](fnint.md) · [`fnjmp`](fnjmp.md)
<!-- END GENERATED -->

Evaluate a spline form at query points (MATLAB `fnval`).

## Details

- `fnval(f, x)` evaluates the spline form `f` — `pp`, `B`, or the rational and tensor variants — at the query point or points `x`, giving a number, an array, or row per query for a vector-valued form.
- Outside the knot range the form's `extrapolate` flag decides, so a spline either clamps outward or extends its end pieces.
- `ppval` runs the same piecewise machinery for `pp` forms specifically.

## Examples

### Basic Examples

```ts
const sp = spline([0, 1, 2, 3], [0, 1, 4, 9]);
fnval(sp, 0.5); // => 0.25
fnval(sp, [0.5, 1]); // => [0.25, 1]
```

## See Also

[`fnder`](fnder.md) differentiates the form first, and [`ppval`](../p/ppval.md) is the `pp`-only entry.
