# jve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-scaled-derivatives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-scaled-derivatives.ts)

**Surfaces:** functions export

**Usage**

```ts
jve(args_0: Complex, args_1: Complex): Complex
jve(args_0: Complex, args_1: number): Complex
jve(args_0: bigint | BigNumber | Fraction, args_1: bigint | BigNumber | Fraction): number
jve(args_0: bigint | BigNumber | Fraction, args_1: number): number
jve(args_0: number, args_1: Complex): Complex
jve(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
jve(args_0: number, args_1: bigint | BigNumber | Fraction): number
jve(args_0: number, args_1: number): number
jve(...args: unknown[]): number | Complex | Float64Array<ArrayBufferLike>
```

**See Also:** [`h2vp`](../h-1/h2vp.md) · [`hankel1e`](../h-1/hankel1e.md) · [`hankel2e`](../h-1/hankel2e.md) · [`i0e`](../i-1/i0e.md) · [`i1e`](../i-1/i1e.md) · [`ive`](../i-2/ive.md) · [`ivp`](../i-2/ivp.md) · [`jvp`](jvp.md)
<!-- END GENERATED -->

Exponentially scaled Bessel function of the first kind: `exp(-|Im z|) J_nu(z)`.

## Details

- This is `scipy.special.jve`, the same function as `besselJe`. The scaling keeps the value finite where `J_nu` grows like `exp(|Im z|)` in the complex plane.
- Returns a `number` for a real argument and a `Complex` for a complex one; the order can be real.

## Examples

### Basic Examples

```ts
jve(1, 10); // => 0.04347274616886153
```

### Scope

```ts
jve(1, new Complex(2, 2)).re; // => 0.21883969572020415
```

## See Also

[`ive`](../i-2/ive.md), [`kve`](../k-2/kve.md).
