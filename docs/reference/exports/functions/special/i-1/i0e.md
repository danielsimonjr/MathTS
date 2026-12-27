# i0e

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-scaled-derivatives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-scaled-derivatives.ts)

**Surfaces:** functions export

**Usage**

```ts
i0e<T extends RealInput>(x: T): RealResult<T>
```

**See Also:** [`h2vp`](../h-1/h2vp.md) · [`hankel1e`](../h-1/hankel1e.md) · [`hankel2e`](../h-1/hankel2e.md) · [`i1e`](i1e.md) · [`ive`](../i-2/ive.md) · [`ivp`](../i-2/ivp.md) · [`jve`](../j/jve.md) · [`jvp`](../j/jvp.md)
<!-- END GENERATED -->

Exponentially scaled modified Bessel function of order 0: `exp(-|x|) I_0(x)`.

## Details

- This is `scipy.special.i0e`. The scaling keeps the value finite where `I_0` overflows: `i0e(1000)` is about `0.0126`, while `I_0(1000)` is not representable.
- Accepts numbers, number arrays and `Float64Array`.

## Examples

### Basic Examples

```ts
i0e(0); // => 1
i0e(1000); // => 0.012617240455891257
```

### Scope

```ts
i1e(-2); // => -0.21526928924893765
```

## See Also

[`i1e`](i1e.md), [`k0e`](../k-1/k0e.md).
