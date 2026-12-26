# sphericalBesselJ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/spherical-bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/spherical-bessel.ts)

**Surfaces:** functions export

**Usage**

```ts
sphericalBesselJ(n: number, x: number): number
```

**See Also:** [`besselJZeros`](../b/besselJZeros.md) · [`hankelH1`](../h-1/hankelH1.md) · [`hankelH2`](../h-1/hankelH2.md) · [`sphericalBesselI`](sphericalBesselI.md) · [`sphericalBesselK`](sphericalBesselK.md) · [`sphericalBesselY`](sphericalBesselY.md)
<!-- END GENERATED -->

Spherical Bessel function of the first kind `j_n(x) = sqrt(pi/(2x)) J_{n+1/2}(x)`.

## Details

- The order `n` must be a non-negative integer; a `NaN` or non-number argument gives `NaN`.
- `x > n` runs the stable upward recurrence from `j_0 = sin(x)/x`; `|x| < 1` uses the power series, whose prefactor vanishes in a finite number of steps for large `n`; the rest uses Miller's downward recurrence with rescaling.

## Examples

### Basic Examples

```ts
sphericalBesselJ(0, 1); // => 0.8414709848078965
sphericalBesselJ(1, 1); // => 0.3011686789397568
```

### Properties and Relations

```ts
sphericalBesselJ(0, 1) === Math.sin(1); // => true
```

## See Also

[`sphericalBesselY`](sphericalBesselY.md), [`sphericalBesselI`](sphericalBesselI.md).
