# reallog

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/exp-power-real.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/exp-power-real.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
reallog(args_0: BigNumber): BigNumber
reallog(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
reallog(args_0: Fraction): number
reallog(args_0: number): number
reallog(...args: unknown[]): unknown
```

**See Also:** [`absArg`](../a-e/absArg.md) · [`angle`](../a-e/angle.md) · [`exp2`](../a-e/exp2.md) · [`fabs`](../f-n/fabs.md) · [`floatPower`](../f-n/floatPower.md) · [`hypotElementwise`](../f-n/hypotElementwise.md) · [`i0`](../f-n/i0.md) · [`ln0`](../f-n/ln0.md)
<!-- END GENERATED -->

Natural logarithm for non-negative real inputs; throw for negative inputs.

## Details

- `reallog(x)` returns `ln(x)` for non-negative real values, with `reallog(0)` equal to `-Infinity`.
- A negative input throws `RangeError` instead of returning a `Complex` logarithm.
- `Fraction` and `BigNumber` inputs follow the same rule; collections map element-wise.

## Examples

### Basic Examples

```ts
reallog(Math.E); // => 1
reallog(0); // => -Infinity
```

### Scope

```ts
reallog([1, Math.E]); // => [0, 1]
```

### Possible Issues

```ts
reallog(NaN); // => NaN
```

## See Also

[`log`](<../../../matrix/(root)/d-l/log.md>), [`realsqrt`](realsqrt.md), and [`realpow`](realpow.md).
