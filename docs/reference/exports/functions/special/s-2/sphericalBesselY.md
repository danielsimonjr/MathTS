# sphericalBesselY

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/spherical-bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/spherical-bessel.ts)

**Surfaces:** functions export

**Usage**

```ts
sphericalBesselY(n: number, x: number): number
```

**See Also:** [`besselJZeros`](../b/besselJZeros.md) · [`hankelH1`](../h-1/hankelH1.md) · [`hankelH2`](../h-1/hankelH2.md) · [`sphericalBesselI`](sphericalBesselI.md) · [`sphericalBesselJ`](sphericalBesselJ.md) · [`sphericalBesselK`](sphericalBesselK.md)
<!-- END GENERATED -->

Spherical Bessel function of the second kind `y_n(x) = sqrt(pi/(2x)) Y_{n+1/2}(x)`.

## Details

- The order `n` must be a non-negative integer. The convention differs from the cylinder form: this is the spherical `y_n`, so `y_0(x) = -cos(x)/x`.
- Upward recurrence runs while `y` decays; the Miller sweep with rescaling carries the rest.

## Examples

### Basic Examples

```ts
sphericalBesselY(0, 1); // => -0.5403023058681398
sphericalBesselY(1, 1); // => -1.3817732906760363
```

## See Also

[`sphericalBesselJ`](sphericalBesselJ.md).
