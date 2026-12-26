# nquad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/rules-and-multiple-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/rules-and-multiple-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
nquad(f: (...coords: number[]) => number, ranges: readonly NQuadRange[], opts?: NQuadOptionsInput): QuadResult
```

**See Also:** [`clenshawCurtis`](../c-1/clenshawCurtis.md) · [`dblquad`](../d/dblquad.md) · [`integral2`](../i/integral2.md) · [`integral3`](../i/integral3.md) · [`quad2d`](../q/quad2d.md) · [`tanhSinh`](../t-w/tanhSinh.md) · [`tplquad`](../t-w/tplquad.md)
<!-- END GENERATED -->

Iterated adaptive quadrature over an N-D box (SciPy `nquad`).

## Details

- `nquad(f, ranges)` integrates over the box with one `[lo, hi]` pair per dimension, nesting adaptive quadratures; the integrand takes one argument per dimension; infinite limits and variable inner limits ride through like `dblquad`'s.
- The result `{ value, error, converged }` reports the estimate; tolerances and subdivision caps come through the options of the module.

## Examples

### Basic Examples

Integrate `x^2` over the unit square's diagonal-free box:

```ts
nquad(
  (x, y) => x * x,
  [
    [0, 1],
    [0, 1],
  ]
); // => { value: 0.33333333333333137, error: 2.609024107869118e-15, converged: true }
```

## See Also

[`dblquad`](../d/dblquad.md) and [`integral2`](../i/integral2.md) are the 2-D named forms, and [`cubature`](../c-2/cubature.md) subdivides the box directly.
