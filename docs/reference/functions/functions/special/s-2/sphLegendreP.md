# sphLegendreP

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/spherical-legendre.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/spherical-legendre.ts)

**Surfaces:** functions export

**Usage**

```ts
sphLegendreP(n: number, m: number, theta: number, diffN?: 0): number
sphLegendreP(n: number, m: number, theta: number, diffN: 1 | 2): number[]
sphLegendreP(n: number, m: number, theta: number, diffN: SphericalDerivativeOrder = 0): number | number[]
```

**See Also:** [`WignerD`](../w/WignerD.md) · [`sphHarmYAll`](sphHarmYAll.md) · [`sphLegendrePAll`](sphLegendrePAll.md)
<!-- END GENERATED -->

Normalised spherical Legendre function `sqrt((2n+1)/(4 pi)) P_n^m(cos theta)`.

## Details

- `scipy.special.sph_legendre_p(n, m, theta)`; the azimuthal phase `e^{i m phi}` is not applied, so the value is real.

## Examples

### Basic Examples

```ts
sphLegendreP(1, 0, Math.PI / 2); // => 2.991827511286337e-17
```

## See Also

[`sphLegendrePAll`](sphLegendrePAll.md).
