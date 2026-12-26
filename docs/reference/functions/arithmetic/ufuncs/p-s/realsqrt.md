# realsqrt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/exp-power-real.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/exp-power-real.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
realsqrt(args_0: BigNumber): BigNumber
realsqrt(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
realsqrt(args_0: Fraction): number
realsqrt(args_0: number): number
realsqrt(...args: unknown[]): unknown
```

**See Also:** [`absArg`](../a-e/absArg.md) · [`angle`](../a-e/angle.md) · [`exp2`](../a-e/exp2.md) · [`fabs`](../f-n/fabs.md) · [`floatPower`](../f-n/floatPower.md) · [`hypotElementwise`](../f-n/hypotElementwise.md) · [`i0`](../f-n/i0.md) · [`ln0`](../f-n/ln0.md)
<!-- END GENERATED -->

Square root for non-negative real inputs; throw for negative inputs.

## Details

- `realsqrt(x)` returns `sqrt(x)` for non-negative real values.
- A negative input throws `RangeError` instead of returning a `Complex` square root.
- `Fraction` and `BigNumber` inputs follow the same rule; collections map element-wise.

## Examples

### Basic Examples

```ts
realsqrt(9); // => 3
```

### Scope

```ts
realsqrt([4, 9]); // => [2, 3]
```

### Properties and Relations

```ts
realsqrt(2) ** 2; // => 2.0000000000000004
```

## See Also

[`sqrt`](../../arith-dispatch/m-s/sqrt.md), [`realpow`](realpow.md), and [`reallog`](reallog.md).
