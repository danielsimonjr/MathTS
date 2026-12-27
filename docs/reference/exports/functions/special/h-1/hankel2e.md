# hankel2e

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-scaled-derivatives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-scaled-derivatives.ts)

**Surfaces:** functions export

**Usage**

```ts
hankel2e<T extends ComplexInput>(nu: number, z: T): AlwaysComplexResult<T>
```

**See Also:** [`h2vp`](h2vp.md) · [`hankel1e`](hankel1e.md) · [`i0e`](../i-1/i0e.md) · [`i1e`](../i-1/i1e.md) · [`ive`](../i-2/ive.md) · [`ivp`](../i-2/ivp.md) · [`jve`](../j/jve.md) · [`jvp`](../j/jvp.md)
<!-- END GENERATED -->

Exponentially scaled Hankel function of the second kind: `exp(iz) H2_nu(z)`.

## Details

- This is `scipy.special.hankel2e`, the mirror of `hankel1e` about the real axis: `hankel2e(nu, z).im` has the opposite sign of `hankel1e(nu, z).im`.
- The result is always a `Complex`.

## Examples

### Basic Examples

```ts
hankel2e(0, 2).re; // => 0.3709118463831391
hankel2e(0, 2).im; // => 0.4159745309869341
```

## See Also

[`hankel1e`](hankel1e.md), [`h2vp`](h2vp.md).
