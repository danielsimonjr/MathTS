# k0e

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-scaled-derivatives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-scaled-derivatives.ts)

**Surfaces:** functions export

**Usage**

```ts
k0e<T extends RealInput>(x: T): RealResult<T>
```

**See Also:** [`h2vp`](../h-1/h2vp.md) · [`hankel1e`](../h-1/hankel1e.md) · [`hankel2e`](../h-1/hankel2e.md) · [`i0e`](../i-1/i0e.md) · [`i1e`](../i-1/i1e.md) · [`ive`](../i-2/ive.md) · [`ivp`](../i-2/ivp.md) · [`jve`](../j/jve.md)
<!-- END GENERATED -->

Exponentially scaled modified Bessel function of the second kind of order 0: `exp(x) K_0(x)`.

## Details

- This is `scipy.special.k0e`. Scaling by `exp(x)` removes the `exp(-x)` decay, so large positive `x` stays representable where `K_0` underflows to `0`.
- `x < 0` gives `NaN`. Accepts numbers, number arrays and `Float64Array`.

## Examples

### Basic Examples

```ts
k0e(1); // => 1.1444630798068942
```

### Possible Issues

```ts
k0e(-1); // => NaN
```

## See Also

[`k1e`](k1e.md), [`i0e`](../i-1/i0e.md).
