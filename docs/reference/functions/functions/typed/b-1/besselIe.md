# besselIe

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/bessel.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
besselIe(args_0: Complex, args_1: Complex): Complex
besselIe(args_0: Complex, args_1: number): Complex
besselIe(args_0: bigint | BigNumber | Fraction, args_1: bigint | BigNumber | Fraction): number
besselIe(args_0: bigint | BigNumber | Fraction, args_1: number): number
besselIe(args_0: number, args_1: Complex): Complex
besselIe(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
besselIe(args_0: number, args_1: bigint | BigNumber | Fraction): number
besselIe(args_0: number, args_1: number): number
besselIe(...args: unknown[]): number | Complex | Float64Array<ArrayBufferLike>
```

**See Also:** [`besselI`](besselI.md) · [`besselJ`](besselJ.md) · [`besselJ0`](besselJ0.md) · [`besselJ1`](besselJ1.md) · [`besselJe`](besselJe.md) · [`besselK`](besselK.md) · [`besselKe`](besselKe.md) · [`besselY`](besselY.md)
<!-- END GENERATED -->

Exponentially scaled modified Bessel (SciPy [`ive`](../../special/i-2/ive.md)).

## Details

- The factor `exp(−|Re(x)|)` offsets the exponential growth of `Iᵥ(x)`. The scaled result remains useful when the unscaled value would overflow.

## Examples

### Basic Examples

```ts
besselIe(0, 1); // => 0.4657596075936408
```

## See Also

[`besselI`](besselI.md).
