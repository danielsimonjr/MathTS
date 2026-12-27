# SphericalHankelH1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-y-derivatives-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-y-derivatives-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
SphericalHankelH1(n: number, z: number | Complex): Complex
```

**See Also:** [`SphericalHankelH2`](SphericalHankelH2.md) · [`wrightBessel`](../w/wrightBessel.md) · [`y0Zeros`](../y-z/y0Zeros.md) · [`y1Zeros`](../y-z/y1Zeros.md) · [`y1pZeros`](../y-z/y1pZeros.md) · [`ynZeros`](../y-z/ynZeros.md) · [`ynpZeros`](../y-z/ynpZeros.md) · [`yvp`](../y-z/yvp.md)
<!-- END GENERATED -->

Spherical Hankel function of the first kind `h_n^(1)(z) = j_n(z) + i y_n(z)`.

## Details

- An integer order `n >= 0` uses `sphericalBesselJ` and `sphericalBesselY` for a real `z` and the upward recurrence of the decaying kind for a complex one; another real order uses `sqrt(pi/(2z)) H^(1)_{n+1/2}(z)`.
- `z = 0` is a pole and gives `NaN`; non-finite real `z` gives `0`.
- The result is always a `Complex`.

## Examples

### Basic Examples

```ts
SphericalHankelH1(0, 1).re; // => 0.8414709848078965
SphericalHankelH1(0, 1).im; // => -0.5403023058681398
```

### Possible Issues

```ts
SphericalHankelH1(0, 0).re; // => NaN
```

## See Also

[`SphericalHankelH2`](SphericalHankelH2.md), [`sphericalBesselJ`](../s-2/sphericalBesselJ.md).
