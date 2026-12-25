# fn2fm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/fn-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/fn-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
fn2fm(f: SplineForm, targetForm: 'pp'): PPForm
fn2fm(f: SplineForm, targetForm: 'B-' | 'sp'): BForm
fn2fm(f: SplineForm, targetForm: 'rp'): RPForm
fn2fm(f: SplineForm, targetForm: 'rB'): RBForm
fn2fm(f: SplineForm, targetForm: 'pp' | 'B-' | 'sp' | 'rp' | 'rB'): PPForm | BForm | RPForm | RBForm
```

**See Also:** [`fnbrk`](fnbrk.md) · [`fnchg`](fnchg.md) · [`fncmb`](fncmb.md) · [`fnder`](fnder.md) · [`fndir`](fndir.md) · [`fnint`](fnint.md) · [`fnjmp`](fnjmp.md) · [`fnmin`](fnmin.md)
<!-- END GENERATED -->

Convert a spline between representations (MATLAB `fn2fm`).

## Details

- `fn2fm(f, target)` re-renders the spline form `f` in the target representation: `'pp'` for piecewise polynomial, `'B-'` or `'sp'` for B-form, `'rp'`/`'rB'` for the rational variants — the same function, a different container.
- Converting a B-form to `pp` pieces exposes the polynomial coefficients; converting back rebuilds the knots, up to representation detail.

## Examples

### Basic Examples

Convert a B-form to a `pp` form and read the piece count:

```ts
fn2fm(spline([0, 1, 2, 3], [0, 1, 4, 9]), 'pp').form; // => 'pp'
```

## See Also

[`fnbrk`](fnbrk.md) reads parts of either representation.
