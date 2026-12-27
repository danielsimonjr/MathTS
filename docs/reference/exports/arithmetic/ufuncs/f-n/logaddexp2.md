# logaddexp2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/exp-power-real.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/exp-power-real.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
logaddexp2(args_0: BigNumber, args_1: BigNumber): BigNumber
logaddexp2(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
logaddexp2(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
logaddexp2(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
logaddexp2(args_0: number, args_1: number): number
logaddexp2(...args: unknown[]): unknown
```

**See Also:** [`absArg`](../a-e/absArg.md) · [`angle`](../a-e/angle.md) · [`exp2`](../a-e/exp2.md) · [`fabs`](fabs.md) · [`floatPower`](floatPower.md) · [`hypotElementwise`](hypotElementwise.md) · [`i0`](i0.md) · [`ln0`](ln0.md)
<!-- END GENERATED -->

Compute `log2(2^x1 + 2^x2)` without overflow or underflow.

## Details

- `logaddexp2(x1, x2)` is the base-2 counterpart of `logaddexp`.
- Equal finite inputs return `x + 1`; equal infinite inputs return the input.
- `BigNumber` and collection inputs use the same algorithm element-wise with broadcasting.

## Examples

### Basic Examples

```ts
logaddexp2(0, 0); // => 1
logaddexp2(1, 2); // => 2.584962500721156
```

### Scope

```ts
logaddexp2([0, 1], [0, 1]); // => [1, 2]
```

### Properties and Relations

```ts
logaddexp2(3, 3) === 4; // => true
```

## See Also

[`logaddexp`](logaddexp.md), [`exp2`](../a-e/exp2.md), and [`log2`](../../arith-dispatch/a-l/log2.md).
