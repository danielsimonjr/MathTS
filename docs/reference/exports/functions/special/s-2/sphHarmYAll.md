# sphHarmYAll

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/spherical-legendre.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/spherical-legendre.ts)

**Surfaces:** functions export

**Usage**

```ts
sphHarmYAll(n: number, m: number, theta: number, phi: number, diffN?: 0): Complex[][]
sphHarmYAll(n: number, m: number, theta: number, phi: number, diffN: 1 | 2): SphericalHarmonicTables
sphHarmYAll(n: number, m: number, theta: number, phi: number, diffN: SphericalDerivativeOrder = 0): Complex[][] | SphericalHarmonicTables
```

**See Also:** [`WignerD`](../w/WignerD.md) · [`sphLegendreP`](sphLegendreP.md) · [`sphLegendrePAll`](sphLegendrePAll.md)
<!-- END GENERATED -->

All spherical harmonics of degrees `0..n` and orders `-m..m` at one point.

## Details

- `scipy.special.sph_harm_y_all`: `result[l][k]` holds degree `l`, orders running `0, 1, ..., m, -m, ..., -1` along the row, so `result[l].at(-k)` is order `-k`; entries with `|order| > l` are 0.
- With `diffN` of 1 or 2 the result is an object that also holds the gradient and the Hessian in `(theta, phi)`.

## Examples

### Basic Examples

```ts
sphHarmYAll(1, 1, Math.PI / 2, 0)[1].at(-1).re; // => 0.3454941494713355
```

### Scope

```ts
sphHarmYAll(1, 1, Math.PI / 2, 0, 1).values[1][0].re; // => 2.991827511286337e-17
```

## See Also

[`sphericalHarmonic`](sphericalHarmonic.md), [`sphLegendrePAll`](sphLegendrePAll.md).
