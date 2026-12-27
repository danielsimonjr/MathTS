# fndir

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/fn-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/fn-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
fndir(f: SplineForm, direction: number | SplineVectorInput): SplineForm
```

**See Also:** [`fn2fm`](fn2fm.md) · [`fnbrk`](fnbrk.md) · [`fnchg`](fnchg.md) · [`fncmb`](fncmb.md) · [`fnder`](fnder.md) · [`fnint`](fnint.md) · [`fnjmp`](fnjmp.md) · [`fnmin`](fnmin.md)
<!-- END GENERATED -->

Directional derivative of a spline form (MATLAB `fndir`).

## Details

- `fndir(f, direction)` builds the spline form whose value at `x` is the derivative of `f` at `x` taken along the direction vector; a scalar direction stands for the single-coordinate unit.
- The result drops one polynomial order per variable touched, as `fnder` does with `[d1, ..., dn]`.

## Examples

### Basic Examples

Directional derivative along `x0 = 1` of a univariate spline equals the first derivative:

```ts
const d = fndir(spline([0, 1, 2, 3], [0, 1, 4, 9]), 1);
fnval(d, 1); // => 2
```

## See Also

[`fnder`](fnder.md) orders derivatives per variable, and [`fnval`](fnval.md) evaluates the result.
