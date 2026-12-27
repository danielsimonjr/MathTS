# fnder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/fn-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/fn-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
fnder(f: SplineForm, dorder: number | readonly [number, number] = 1): SplineForm
```

**See Also:** [`fn2fm`](fn2fm.md) · [`fnbrk`](fnbrk.md) · [`fnchg`](fnchg.md) · [`fncmb`](fncmb.md) · [`fndir`](fndir.md) · [`fnint`](fnint.md) · [`fnjmp`](fnjmp.md) · [`fnmin`](fnmin.md)
<!-- END GENERATED -->

Differentiate a spline form (MATLAB `fnder`).

## Details

- `fnder(f, dorder?)` returns a new spline form for the `dorder`-th derivative (default `1`); the result drops one polynomial order per derivative over the same breaks.
- A `[dx, dy]` pair differentiates the two variables of a 2-D form, and the order-`0` call returns the form itself.
- Evaluate the derivative with [`fnval`](fnval.md) as any other form.

## Examples

### Basic Examples

First derivative of a quadratic interpolant, evaluated mid-interval:

```ts
const d = fnder(spline([0, 1, 2, 3], [0, 1, 4, 9]), 1);
fnval(d, 1); // => 2
```

## See Also

[`fndir`](fndir.md) differentiates in one direction, [`fnint`](fnint.md) is the inverse operation, and [`fntlr`](fntlr.md) gives a full Taylor block.
