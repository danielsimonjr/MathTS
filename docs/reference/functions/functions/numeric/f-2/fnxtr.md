# fnxtr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/fn-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/fn-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
fnxtr(f: SplineForm, order = 2): PPForm
```

**See Also:** [`fn2fm`](fn2fm.md) · [`fnbrk`](fnbrk.md) · [`fnchg`](fnchg.md) · [`fncmb`](fncmb.md) · [`fnder`](fnder.md) · [`fndir`](fndir.md) · [`fnint`](fnint.md) · [`fnjmp`](fnjmp.md)
<!-- END GENERATED -->

Extend a spline outside its interval by a polynomial end piece (MATLAB `fnxtr`).

## Details

- `fnxtr(f, order?)` rebuilds the univariate form `f` with low-order end pieces that extend the spline outside `[a, b]`: `order = 1` holds the end values constant, `order = 2` (default) follows the end tangents linearly, and `order = 3` matches value and first two derivatives.
- The interior pieces never change; only the two end pieces are replaced.

## Examples

### Basic Examples

Value and slope of the natural end piece of the `x^2` interpolant, extended linearly at `x = -1`:

```ts
fnval(fnxtr(csapi([0, 1, 2, 3], [0, 1, 4, 9]), 2), -1); // => 0
```

A constant extension holds the end value:

```ts
fnval(fnxtr(csapi([0, 1, 2, 3], [0, 1, 4, 9]), 1), -0.5); // => 0
```

## See Also

A form's `extrapolate` flag decides without replacement, and [`fnval`](fnval.md) evaluates the extension.
