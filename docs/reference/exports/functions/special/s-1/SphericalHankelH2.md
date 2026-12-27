# SphericalHankelH2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-y-derivatives-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-y-derivatives-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
SphericalHankelH2(n: number, z: number | Complex): Complex
```

**See Also:** [`SphericalHankelH1`](SphericalHankelH1.md) · [`wrightBessel`](../w/wrightBessel.md) · [`y0Zeros`](../y-z/y0Zeros.md) · [`y1Zeros`](../y-z/y1Zeros.md) · [`y1pZeros`](../y-z/y1pZeros.md) · [`ynZeros`](../y-z/ynZeros.md) · [`ynpZeros`](../y-z/ynpZeros.md) · [`yvp`](../y-z/yvp.md)
<!-- END GENERATED -->

Spherical Hankel function of the second kind `h_n^(2)(z) = j_n(z) - i y_n(z)`.

## Details

- Same domain and methods as `SphericalHankelH1`; only the sign of the `y_n` part differs. For a complex `z` in the lower half-plane the decaying upward recurrence runs, and elsewhere `h^(2) = 2 j_n - h^(1)`.
- `z = 0` gives `NaN`.

## Examples

### Basic Examples

```ts
SphericalHankelH2(0, 1).re; // => 0.8414709848078965
SphericalHankelH2(0, 1).im; // => 0.5403023058681398
```

## See Also

[`SphericalHankelH1`](SphericalHankelH1.md), [`sphericalBesselY`](../s-2/sphericalBesselY.md).
