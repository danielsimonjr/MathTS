# hankelH2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/spherical-bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/spherical-bessel.ts)

**Surfaces:** functions export

**Usage**

```ts
hankelH2(nu: number, x: number): Complex
```

**See Also:** [`besselJZeros`](../b/besselJZeros.md) · [`hankelH1`](hankelH1.md) · [`sphericalBesselI`](../s-2/sphericalBesselI.md) · [`sphericalBesselJ`](../s-2/sphericalBesselJ.md) · [`sphericalBesselK`](../s-2/sphericalBesselK.md) · [`sphericalBesselY`](../s-2/sphericalBesselY.md)
<!-- END GENERATED -->

Hankel function of the second kind `H2_nu(x) = J_nu(x) - i Y_nu(x)`, real order and argument.

## Details

- The result is a `Complex`; it is the complex conjugate of `\`hankelH1\`` at the same real arguments.

## Examples

### Basic Examples

```ts
hankelH2(0, 1).re; // => 0.7651976865579666
hankelH2(0, 1).im; // => -0.088256964215677
```

## See Also

[`hankelH1`](hankelH1.md), [`hankel2e`](hankel2e.md).
