# hankelH1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/spherical-bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/spherical-bessel.ts)

**Surfaces:** functions export

**Usage**

```ts
hankelH1(nu: number, x: number): Complex
```

**See Also:** [`besselJZeros`](../b/besselJZeros.md) · [`hankelH2`](hankelH2.md) · [`sphericalBesselI`](../s-2/sphericalBesselI.md) · [`sphericalBesselJ`](../s-2/sphericalBesselJ.md) · [`sphericalBesselK`](../s-2/sphericalBesselK.md) · [`sphericalBesselY`](../s-2/sphericalBesselY.md)
<!-- END GENERATED -->

Hankel function of the first kind `H1_nu(x) = J_nu(x) + i Y_nu(x)`, real order and argument.

## Details

- The result is always a `Complex` because the function is complex away from the positive real axis. The order can be any real number.

## Examples

### Basic Examples

```ts
hankelH1(0, 1).re; // => 0.7651976865579666
hankelH1(0, 1).im; // => 0.088256964215677
```

## See Also

[`hankelH2`](hankelH2.md), [`hankel1e`](hankel1e.md).
