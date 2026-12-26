# sphLegendrePAll

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/spherical-legendre.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/spherical-legendre.ts)

**Surfaces:** functions export

**Usage**

```ts
sphLegendrePAll(n: number, m: number, theta: number, diffN?: 0): number[][]
sphLegendrePAll(n: number, m: number, theta: number, diffN: 1 | 2): number[][][]
sphLegendrePAll(n: number, m: number, theta: number, diffN: SphericalDerivativeOrder = 0): number[][] | number[][][]
```

**See Also:** [`WignerD`](../w/WignerD.md) · [`sphHarmYAll`](sphHarmYAll.md) · [`sphLegendreP`](sphLegendreP.md)
<!-- END GENERATED -->

All spherical Legendre functions of degrees `0..n` and orders `0..m, -m..-1`, with derivatives.

## Details

- `scipy.special.sph_legendre_p_all`: `table[l][j]` with the SciPy column order; `diffN` of 1 or 2 adds derivative rows.

## Examples

### Basic Examples

```ts
sphLegendrePAll(1, 1, Math.PI / 2, 0)[0][0]; // => 0.28209479177387814
sphLegendrePAll(1, 1, Math.PI / 2, 1)[1][1][1]; // => -2.115541521371041e-17
```

## See Also

[`sphLegendreP`](sphLegendreP.md), [`sphHarmYAll`](sphHarmYAll.md).
