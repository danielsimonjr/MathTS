# sinfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/named-curve-fits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/named-curve-fits.ts)

**Surfaces:** functions export

**Usage**

```ts
sinfit(vx: SplineVectorInput, vy: SplineVectorInput, vg?: SplineVectorInput): number[]
```

**See Also:** [`Fit`](../f-1/Fit.md) · [`LeastSquaresFit`](../l-1/LeastSquaresFit.md) · [`confidence`](../c-1/confidence.md) · [`genfit`](../g-h/genfit.md) · [`lgsfit`](../l-1/lgsfit.md) · [`linfit`](../l-1/linfit.md) · [`lnfit`](../l-1/lnfit.md) · [`medfit`](../m/medfit.md)
<!-- END GENERATED -->

Unit-frequency sine fit (Mathcad `sinfit`).

## Details

- `sinfit(vx, vy, vg, E?)` fits `a * sin(x + b) + c` — linear in `a cos b`, `a sin b` and `c`, so the fit is the exact least-squares solution; a guess `vg` selects the equivalent phase-amplitude pair nearest it, otherwise `a >= 0` and `-pi < b <= pi`.
- Abscissae are radians; the optional `E` adds the common caller weighting.

## Examples

### Basic Examples

```ts
sinfit([1, 2, 3, 4], [2.1, 3.9, 6.2, 7.8], [1, 0, 0]); // => [2.7738962247581966, -2.4553044699638096, 4.941232867516498]
```

## See Also

[`pwrfit`](../p/pwrfit.md) and [`lgsfit`](../l-1/lgsfit.md) cover the other named nonlinear curves, and [`linfit`](../l-1/linfit.md) fits free bases.
