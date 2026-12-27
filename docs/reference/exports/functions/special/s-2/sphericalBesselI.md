# sphericalBesselI

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/spherical-bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/spherical-bessel.ts)

**Surfaces:** functions export

**Usage**

```ts
sphericalBesselI(n: number, x: number): number
```

**See Also:** [`besselJZeros`](../b/besselJZeros.md) · [`hankelH1`](../h-1/hankelH1.md) · [`hankelH2`](../h-1/hankelH2.md) · [`sphericalBesselJ`](sphericalBesselJ.md) · [`sphericalBesselK`](sphericalBesselK.md) · [`sphericalBesselY`](sphericalBesselY.md)
<!-- END GENERATED -->

Modified spherical Bessel function of the first kind `i_n(x) = sqrt(pi/(2x)) I_{n+1/2}(x)`.

## Details

- The order `n` must be a non-negative integer. All terms of the power series share their sign, so growth is quick; `i_0(x) = sinh(x)/x`.
- Large `x` is carried in logarithms, so the value stays accurate to underflow rather than losing it early.

## Examples

### Basic Examples

```ts
sphericalBesselI(0, 1); // => 1.1752011936438014
sphericalBesselI(1, 1); // => 0.3678794411714422
```

## See Also

[`sphericalBesselK`](sphericalBesselK.md).
