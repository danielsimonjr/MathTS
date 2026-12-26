# besselKe

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/bessel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/bessel.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
besselKe(args_0: Complex, args_1: Complex): Complex
besselKe(args_0: Complex, args_1: number): Complex
besselKe(args_0: bigint | BigNumber | Fraction, args_1: bigint | BigNumber | Fraction): number
besselKe(args_0: bigint | BigNumber | Fraction, args_1: number): number
besselKe(args_0: number, args_1: Complex): Complex
besselKe(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
besselKe(args_0: number, args_1: bigint | BigNumber | Fraction): number
besselKe(args_0: number, args_1: number): number
besselKe(...args: unknown[]): number | Complex | Float64Array<ArrayBufferLike>
```

**See Also:** [`besselI`](besselI.md) · [`besselIe`](besselIe.md) · [`besselJ`](besselJ.md) · [`besselJ0`](besselJ0.md) · [`besselJ1`](besselJ1.md) · [`besselJe`](besselJe.md) · [`besselK`](besselK.md) · [`besselY`](besselY.md)
<!-- END GENERATED -->

Exponentially scaled modified Bessel of the second kind (SciPy [`kve`](../../special/k-2/kve.md)).

## Details

- The factor `exp(x)` offsets the exponential decay of `Kᵥ(x)`. Use this form for large positive arguments to avoid underflow.

## Examples

### Basic Examples

```ts
besselKe(0, 1); // => 1.1444630798068942
```

## See Also

[`besselK`](besselK.md).
