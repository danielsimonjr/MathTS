# hankel1e

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-scaled-derivatives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-scaled-derivatives.ts)

**Surfaces:** functions export

**Usage**

```ts
hankel1e<T extends ComplexInput>(nu: number, z: T): AlwaysComplexResult<T>
```

**See Also:** [`h2vp`](h2vp.md) · [`hankel2e`](hankel2e.md) · [`i0e`](../i-1/i0e.md) · [`i1e`](../i-1/i1e.md) · [`ive`](../i-2/ive.md) · [`ivp`](../i-2/ivp.md) · [`jve`](../j/jve.md) · [`jvp`](../j/jvp.md)
<!-- END GENERATED -->

Exponentially scaled Hankel function of the first kind: `exp(-iz) H1_nu(z)`.

## Details

- This is `scipy.special.hankel1e`. In the half-plane where `H1` decays, the value comes from the scaled kernel `K_nu(-iz)` (DLMF 10.27.8); elsewhere scaled `J` and `Y` add without cancellation.
- The result is always a `Complex`, even for real arguments, because the scaling factor `exp(-iz)` is complex.

## Examples

### Basic Examples

```ts
hankel1e(0, 2).re; // => 0.3709118463831393
hankel1e(0, 2).im; // => -0.4159745309869338
```

## See Also

[`hankel2e`](hankel2e.md), [`h1vp`](h1vp.md).
