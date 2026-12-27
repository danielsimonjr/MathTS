# tanhSinh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/rules-and-multiple-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/rules-and-multiple-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
tanhSinh(f: (x: number) => number, a: number, b: number, opts?: TanhSinhOptions): QuadResult
tanhSinh(f: (x: UnitInstance) => UnitInstance, a: UnitInstance, b: UnitInstance, opts?: TanhSinhOptions): UnitQuadResult
tanhSinh(f: (x: UnitInstance) => number, a: UnitInstance, b: UnitInstance, opts?: TanhSinhOptions): UnitQuadResult
tanhSinh(f: (x: number) => UnitInstance, a: number, b: number, opts?: TanhSinhOptions): UnitQuadResult
tanhSinh(f: (x: NumericOrUnit) => NumericOrUnit, a: NumericOrUnit, b: NumericOrUnit, opts?: TanhSinhOptions): QuadResult | UnitQuadResult
tanhSinh(f: (x: never) => unknown, a: NumericOrUnit, b: NumericOrUnit, opts: TanhSinhOptions = {}): QuadResult | UnitQuadResult
```

**See Also:** [`clenshawCurtis`](../c-1/clenshawCurtis.md) · [`dblquad`](../d/dblquad.md) · [`integral2`](../i/integral2.md) · [`integral3`](../i/integral3.md) · [`nquad`](../n/nquad.md) · [`quad2d`](../q/quad2d.md) · [`tplquad`](tplquad.md)
<!-- END GENERATED -->

Tanh-sinh (double-exponential) quadrature.

## Details

- `tanhSinh(f, a, b, opts?)` integrates the scalar or unit-bearing integrand over finite or infinite limits by the double-exponential rule, whose endpoint-zero nodes tame endpoint singularities; the result `{ value, error, converged }` carries the estimate.
- Tolerances, the level cap and the unit adapter ride on `opts`.

## Examples

### Basic Examples

The sine integral over a unit interval:

```ts
tanhSinh(Math.sin, 0, 1).value; // => 0.45969769413186046
```

## See Also

[`clenshawCurtis`](../c-1/clenshawCurtis.md) and [`romb`](../r-1/romb.md) cover smooth finite intervals, and [`quadgk`](../q/quadgk.md) adapts.
