# k1e

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-scaled-derivatives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-scaled-derivatives.ts)

**Surfaces:** functions export

**Usage**

```ts
k1e<T extends RealInput>(x: T): RealResult<T>
```

**See Also:** [`h2vp`](../h-1/h2vp.md) · [`hankel1e`](../h-1/hankel1e.md) · [`hankel2e`](../h-1/hankel2e.md) · [`i0e`](../i-1/i0e.md) · [`i1e`](../i-1/i1e.md) · [`ive`](../i-2/ive.md) · [`ivp`](../i-2/ivp.md) · [`jve`](../j/jve.md)
<!-- END GENERATED -->

Exponentially scaled modified Bessel function of the second kind of order 1: `exp(x) K_1(x)`.

## Details

- This is `scipy.special.k1e`. Scaling by `exp(x)` removes the `exp(-x)` decay of `K_1`.
- `x < 0` gives `NaN`. Accepts numbers, number arrays and `Float64Array`.

## Examples

### Basic Examples

```ts
k1e(1); // => 1.6361534862632563
```

## See Also

[`k0e`](k0e.md), [`i1e`](../i-1/i1e.md).
