# i1e

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-scaled-derivatives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-scaled-derivatives.ts)

**Surfaces:** functions export

**Usage**

```ts
i1e<T extends RealInput>(x: T): RealResult<T>
```

**See Also:** [`h2vp`](../h-1/h2vp.md) · [`hankel1e`](../h-1/hankel1e.md) · [`hankel2e`](../h-1/hankel2e.md) · [`i0e`](i0e.md) · [`ive`](../i-2/ive.md) · [`ivp`](../i-2/ivp.md) · [`jve`](../j/jve.md) · [`jvp`](../j/jvp.md)
<!-- END GENERATED -->

Exponentially scaled modified Bessel function of order 1: `exp(-|x|) I_1(x)`.

## Details

- This is `scipy.special.i1e`. The scaling keeps the value finite where `I_1` overflows, and keeps the sign: `i1e(-2)` is negative, like `I_1(-2)`.
- Accepts numbers, number arrays and `Float64Array`.

## Examples

### Basic Examples

```ts
i1e(0); // => 0
i1e(-2); // => -0.21526928924893765
```

## See Also

[`i0e`](i0e.md), [`k1e`](../k-1/k1e.md).
