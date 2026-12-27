# WignerD

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/spherical-legendre.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/spherical-legendre.ts)

**Surfaces:** functions export

**Usage**

```ts
WignerD(indices: readonly [number, number, number], theta: number): number
WignerD(indices: readonly [number, number, number], theta: number, phi: number): Complex
WignerD(indices: readonly [number, number, number], psi: number, theta: number, phi: number): Complex
WignerD(indices: readonly [number, number, number], ...angles: number[]): number | Complex
```

**See Also:** [`sphHarmYAll`](../s-2/sphHarmYAll.md) · [`sphLegendreP`](../s-2/sphLegendreP.md) · [`sphLegendrePAll`](../s-2/sphLegendrePAll.md)
<!-- END GENERATED -->

Wigner D-function `<j m1| exp(-i theta J_y) |j m2>`.

## Details

- Wolfram `WignerD[{j, m1, m2}, theta]`: the 3-argument short form computes the small `d`-matrix from one Jacobi polynomial; adding the azimuth `phi` gives the full phase form as a `Complex`.

## Examples

### Basic Examples

```ts
WignerD([1, 0, 0], 0.5); // => 0.8775825618903728
```

## See Also

[`sphHarmYAll`](../s-2/sphHarmYAll.md).
