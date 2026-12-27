# fnmin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/fn-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/fn-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
fnmin(f: SplineForm, interv?: readonly [number, number]): FnMinResult
```

**See Also:** [`fn2fm`](fn2fm.md) · [`fnbrk`](fnbrk.md) · [`fnchg`](fnchg.md) · [`fncmb`](fncmb.md) · [`fnder`](fnder.md) · [`fndir`](fndir.md) · [`fnint`](fnint.md) · [`fnjmp`](fnjmp.md)
<!-- END GENERATED -->

Minimum of a spline on its interval (MATLAB `fnmin`).

## Details

- `fnmin(f)` returns `{ minval, minsite }` — the least value of the spline `f` over its full range and the site where it occurs, found by searching each polynomial piece analytically.
- `fnmin(f, [a, b])` restricts the search to the interval `[a, b]` inside the range.

## Examples

### Basic Examples

The quadratic interpolant of `x^2` bottoms at 0:

```ts
fnmin(spline([0, 1, 2, 3], [0, 1, 4, 9])).minval; // => -1.9721522630525269e-31
```

### Possible Issues

The reported site carries round-off of the root find, not an exact break:

```ts
fnmin(spline([0, 1, 2, 3], [0, 1, 4, 9])).minsite; // => 4.44089209850062e-16
```

## See Also

[`fnzeros`](fnzeros.md) locates where the form crosses zero, and [`fnval`](fnval.md) evaluates both end points.
