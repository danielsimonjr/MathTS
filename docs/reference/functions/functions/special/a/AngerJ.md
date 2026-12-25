# AngerJ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-integrals-anger.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-integrals-anger.ts)

**Surfaces:** functions export

**Usage**

```ts
AngerJ(nu: number, z: number): number
AngerJ(nu: number, z: Complex): Complex
AngerJ(nu: number, z: number | Complex): number | Complex
AngerJ(nu: number, z: number | Complex): number | Complex
```

**See Also:** [`besselpoly`](../b/besselpoly.md) · [`h1vp`](../h-1/h1vp.md)
<!-- END GENERATED -->

Anger function `J_nu(z)`, the entire function `(1/pi) integral_0^pi cos(nu t - z sin t) dt`.

## Details

- For an integer `nu` the Anger function is the Bessel function `J_nu(z)`, and the call dispatches directly to the Bessel surface.
- `z` real gives a `number`, `z` complex a `Complex`. The function is entire in `z`, so complex `z` is supported all over the plane.
- Three regimes: an ascending power series for `|z| <= 2`, a DLMF 11.11 asymptotic in `J` plus correction for very large `|z|`, and Gauss-Legendre quadrature of the integral in between.

## Examples

### Basic Examples

```ts
AngerJ(0.5, 1); // => 0.855165309679262
AngerJ(1, 2); // => 0.5767248077568736
```

### Scope

```ts
AngerJ(1, new Complex(1, 1)).re; // => 0.6141603349229037
AngerJ(1, new Complex(1, 1)).im; // => 0.36502802882708785
```

## See Also

[`besselpoly`](../b/besselpoly.md), [`WeberE`](../w/WeberE.md).
