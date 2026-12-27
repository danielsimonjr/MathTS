# h2vp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-scaled-derivatives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-scaled-derivatives.ts)

**Surfaces:** functions export

**Usage**

```ts
h2vp(nu: number, z: number | Complex, n?: number): Complex
h2vp<T extends ComplexInput>(nu: number, z: T, n?: number): AlwaysComplexResult<T>
h2vp<T extends ComplexInput>(nu: number, z: T, n = 1): AlwaysComplexResult<T>
```

**See Also:** [`hankel1e`](hankel1e.md) · [`hankel2e`](hankel2e.md) · [`i0e`](../i-1/i0e.md) · [`i1e`](../i-1/i1e.md) · [`ive`](../i-2/ive.md) · [`ivp`](../i-2/ivp.md) · [`jve`](../j/jve.md) · [`jvp`](../j/jvp.md)
<!-- END GENERATED -->

The `n`-th derivative of the Hankel function of the second kind `H2_nu` with respect to `z`.

## Details

- Uses the DLMF 10.6.7 binomial sum, evaluated on `H2`. The result is always a `Complex`.
- `n = 0` gives `H2_nu(z)` itself; `n` must be an integer from 0 to 500. The default is `n = 1`, the SciPy `h2vp(v, z)` behaviour.

## Examples

### Basic Examples

```ts
h2vp(0, 1).re; // => -0.44005058574493344
h2vp(0, 1).im; // => -0.7812128213002882
```

## See Also

[`h1vp`](h1vp.md), [`hankel2e`](hankel2e.md).
