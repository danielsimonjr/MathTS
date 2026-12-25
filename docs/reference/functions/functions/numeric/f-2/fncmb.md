# fncmb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/fn-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/fn-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
fncmb(f: SplineForm, second: number | '+' | '-' | '*' | readonly (readonly number[])[], g?: SplineForm, b?: number): PPForm
```

**See Also:** [`fn2fm`](fn2fm.md) · [`fnbrk`](fnbrk.md) · [`fnchg`](fnchg.md) · [`fnder`](fnder.md) · [`fndir`](fndir.md) · [`fnint`](fnint.md) · [`fnjmp`](fnjmp.md) · [`fnmin`](fnmin.md)
<!-- END GENERATED -->

Combine spline forms (MATLAB `fncmb`).

## Details

- `fncmb(f, g)` returns the form of the pointwise sum `f + g` when two forms share their domain; scalar multipliers weigh each form first.
- `fncmb(f, fun)` maps the form through the matrix-valued function `fun`, producing a new form of the multiplied dimension.
- One form alone is lifted to an object usable with the `fn*` suite; incompatible domains throw.

## Examples

### Basic Examples

Add the interpolant to itself with a weight of 2:

```ts
const sp = spline([0, 1, 2, 3], [0, 1, 4, 9]);
fnval(fncmb(sp, 2, sp), 1); // => 3
```

## See Also

[`fn2fm`](fn2fm.md) converts representations so mismatched forms can meet.
