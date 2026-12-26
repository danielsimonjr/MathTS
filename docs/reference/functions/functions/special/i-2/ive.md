# ive

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-scaled-derivatives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-scaled-derivatives.ts)

**Surfaces:** functions export

**Usage**

```ts
ive(args_0: Complex, args_1: Complex): Complex
ive(args_0: Complex, args_1: number): Complex
ive(args_0: bigint | BigNumber | Fraction, args_1: bigint | BigNumber | Fraction): number
ive(args_0: bigint | BigNumber | Fraction, args_1: number): number
ive(args_0: number, args_1: Complex): Complex
ive(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
ive(args_0: number, args_1: bigint | BigNumber | Fraction): number
ive(args_0: number, args_1: number): number
ive(...args: unknown[]): number | Complex | Float64Array<ArrayBufferLike>
```

**See Also:** [`h2vp`](../h-1/h2vp.md) · [`hankel1e`](../h-1/hankel1e.md) · [`hankel2e`](../h-1/hankel2e.md) · [`i0e`](../i-1/i0e.md) · [`i1e`](../i-1/i1e.md) · [`ivp`](ivp.md) · [`jve`](../j/jve.md) · [`jvp`](../j/jvp.md)
<!-- END GENERATED -->

Exponentially scaled modified Bessel function: `exp(-|Re z|) I_nu(z)`.

## Details

- This is `scipy.special.ive`, the same function as `besselIe`. The scaling keeps the value finite where `I_nu` grows like `exp(Re z)` on the positive axis.
- Returns a `number` for a real argument and a `Complex` for a complex one.

## Examples

### Basic Examples

```ts
ive(1, 10); // => 0.1212626813844555
```

## See Also

[`jve`](../j/jve.md), [`kve`](../k-2/kve.md).
