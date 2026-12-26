# sphericalBesselK

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/spherical-bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/spherical-bessel.ts)

**Surfaces:** functions export

**Usage**

```ts
sphericalBesselK(n: number, x: number): number
```

**See Also:** [`besselJZeros`](../b/besselJZeros.md) · [`hankelH1`](../h-1/hankelH1.md) · [`hankelH2`](../h-1/hankelH2.md) · [`sphericalBesselI`](sphericalBesselI.md) · [`sphericalBesselJ`](sphericalBesselJ.md) · [`sphericalBesselY`](sphericalBesselY.md)
<!-- END GENERATED -->

Modified spherical Bessel function of the second kind `k_n(x) = sqrt(pi/(2x)) K_{n+1/2}(x)`.

## Details

- The order `n` must be a non-negative integer. `k_0(x) = (pi/2) e^{-x}/x` decays exponentially, so the downward recurrence is rescaled to keep values representable.

## Examples

### Basic Examples

```ts
sphericalBesselK(0, 1); // => 0.5778636748954609
sphericalBesselK(1, 1); // => 1.1557273497909217
```

## See Also

[`sphericalBesselI`](sphericalBesselI.md).
