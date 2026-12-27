# kve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-scaled-derivatives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-scaled-derivatives.ts)

**Surfaces:** functions export

**Usage**

```ts
kve(args_0: Complex, args_1: Complex): Complex
kve(args_0: Complex, args_1: number): Complex
kve(args_0: bigint | BigNumber | Fraction, args_1: bigint | BigNumber | Fraction): number
kve(args_0: bigint | BigNumber | Fraction, args_1: number): number
kve(args_0: number, args_1: Complex): Complex
kve(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
kve(args_0: number, args_1: bigint | BigNumber | Fraction): number
kve(args_0: number, args_1: number): number
kve(...args: unknown[]): number | Complex | Float64Array<ArrayBufferLike>
```

**See Also:** [`h2vp`](../h-1/h2vp.md) · [`hankel1e`](../h-1/hankel1e.md) · [`hankel2e`](../h-1/hankel2e.md) · [`i0e`](../i-1/i0e.md) · [`i1e`](../i-1/i1e.md) · [`ive`](../i-2/ive.md) · [`ivp`](../i-2/ivp.md) · [`jve`](../j/jve.md)
<!-- END GENERATED -->

Exponentially scaled modified Bessel function of the second kind: `exp(z) K_nu(z)`.

## Details

- This is `scipy.special.kve`, the same function as `besselKe`. The scaling removes the `exp(-Re z)` decay of `K_nu`, so the value is finite where the raw `K` underflows to `0`.
- Returns a `number` for a real argument and a `Complex` for a complex one.

## Examples

### Basic Examples

```ts
kve(1, 10); // => 0.4107665705957887
```

### Scope

```ts
kve(1, new Complex(2, 2)).re; // => 0.7284662866196544
```

## See Also

[`jve`](../j/jve.md), [`ive`](../i-2/ive.md).
