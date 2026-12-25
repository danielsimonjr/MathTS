# fnchg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/fn-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/fn-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
fnchg(f: SplineForm, part: string, value: unknown): SplineForm
```

**See Also:** [`fn2fm`](fn2fm.md) · [`fnbrk`](fnbrk.md) · [`fncmb`](fncmb.md) · [`fnder`](fnder.md) · [`fndir`](fndir.md) · [`fnint`](fnint.md) · [`fnjmp`](fnjmp.md) · [`fnmin`](fnmin.md)
<!-- END GENERATED -->

Change a part of a spline form (MATLAB `fnchg`).

## Details

- `fnchg(f, part, value)` returns the form `f` with the named part replaced — typical uses are the `extrapolate` flag, the knot interval of a `pp` form, or a coefficient row.
- The form is not modified in place; a new object of the same representation comes back.

## Examples

### Basic Examples

Turn extrapolation on a piecewise form off:

```ts
const sp = spline([0, 1, 2, 3], [0, 1, 4, 9]);
fnchg(sp, 'extrapolate', false).extrapolate; // => false
sp.extrapolate; // => true
```

## See Also

[`fnbrk`](fnbrk.md) reads the parts this writes.
