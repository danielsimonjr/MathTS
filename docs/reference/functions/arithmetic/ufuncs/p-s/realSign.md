# realSign

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/exp-power-real.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/exp-power-real.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
realSign(args_0: BigNumber): BigNumber
realSign(args_0: Complex): number
realSign(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
realSign(args_0: Fraction): Fraction
realSign(args_0: bigint): bigint
realSign(args_0: number): number
realSign(...args: unknown[]): unknown
```

**See Also:** [`absArg`](../a-e/absArg.md) · [`angle`](../a-e/angle.md) · [`exp2`](../a-e/exp2.md) · [`fabs`](../f-n/fabs.md) · [`floatPower`](../f-n/floatPower.md) · [`hypotElementwise`](../f-n/hypotElementwise.md) · [`i0`](../f-n/i0.md) · [`ln0`](../f-n/ln0.md)
<!-- END GENERATED -->

Sign of a real value: `-1`, `0`, or `1`.

## Details

- `realSign(x)` returns `-1` for a negative value, `1` for a positive value, and `0` for zero.
- A `NaN` input returns `NaN`; a real-valued `Complex` returns the sign of its real part.
- A `Complex` with a non-zero imaginary part throws `RangeError`.

## Examples

### Basic Examples

```ts
realSign(-5); // => -1
realSign(0); // => 0
```

### Scope

```ts
realSign([-2, 0, 3]); // => [-1, 0, 1]
```

### Properties and Relations

```ts
realSign(-3n); // => -1n
```

## See Also

[`sign`](../../arith-dispatch/m-s/sign.md), [`realAbs`](realAbs.md), and [`unitize`](../t-v/unitize.md).
