# fabs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/exp-power-real.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/exp-power-real.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fabs(args_0: BigNumber): BigNumber
fabs(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
fabs(args_0: Fraction): Fraction
fabs(args_0: bigint): number
fabs(args_0: number): number
fabs(...args: unknown[]): unknown
```

**See Also:** [`absArg`](../a-e/absArg.md) · [`angle`](../a-e/angle.md) · [`exp2`](../a-e/exp2.md) · [`floatPower`](floatPower.md) · [`hypotElementwise`](hypotElementwise.md) · [`i0`](i0.md) · [`ln0`](ln0.md) · [`logaddexp`](logaddexp.md)
<!-- END GENERATED -->

Real-only floating-point absolute value.

## Details

- `fabs(x)` returns `Math.abs(x)` for a real number.
- A `bigint` input returns a `number`, while `Fraction` and `BigNumber` inputs keep their type.
- `Complex` is not accepted; use `abs` for the complex magnitude.

## Examples

### Basic Examples

```ts
fabs(-3.5); // => 3.5
```

### Scope

```ts
fabs([-1, 2]); // => [1, 2]
```

### Properties and Relations

```ts
fabs(-5) === Math.abs(-5); // => true
```

## See Also

[`abs`](../../arith-dispatch/a-l/abs.md), [`realAbs`](../p-s/realAbs.md), and [`signbit`](../p-s/signbit.md).
