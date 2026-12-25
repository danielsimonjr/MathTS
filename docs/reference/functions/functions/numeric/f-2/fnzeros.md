# fnzeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/fn-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/fn-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
fnzeros(f: SplineForm, interv?: readonly [number, number]): number[]
```

**See Also:** [`fn2fm`](fn2fm.md) · [`fnbrk`](fnbrk.md) · [`fnchg`](fnchg.md) · [`fncmb`](fncmb.md) · [`fnder`](fnder.md) · [`fndir`](fndir.md) · [`fnint`](fnint.md) · [`fnjmp`](fnjmp.md)
<!-- END GENERATED -->

Zeros of a spline (SciPy/`fnzeros` convention).

## Details

- `fnzeros(f)` returns the sorted sites in the form's range where the spline `f` vanishes, found per piece by polynomial root isolation and de-duplication at the breaks.
- Each zero is a real site inside the knot range; multiplicities are collapsed to one entry.

## Examples

### Basic Examples

The interpolant of `x^2` touches zero at 0:

```ts
fnzeros(spline([0, 1, 2, 3], [0, 1, 4, 9])); // => [0]
```

A zig-zag spline crosses zero once per dip:

```ts
fnzeros(csape([0, 1, 2, 3, 4], [1, 0, 1, 0, 1], 'not-a-knot')); // => [0.38196601125010504, 1, 3, 3.618033988749895]
```

## See Also

[`fnmin`](fnzeros.md) finds extrema instead of zeros, and [`fnval`](fnval.md) checks the values.
