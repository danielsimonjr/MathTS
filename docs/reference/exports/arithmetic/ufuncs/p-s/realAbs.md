# realAbs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/exp-power-real.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/exp-power-real.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
realAbs(args_0: BigNumber): BigNumber
realAbs(args_0: Complex): number
realAbs(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
realAbs(args_0: Fraction): Fraction
realAbs(args_0: bigint): bigint
realAbs(args_0: number): number
realAbs(...args: unknown[]): unknown
```

**See Also:** [`absArg`](../a-e/absArg.md) · [`angle`](../a-e/angle.md) · [`exp2`](../a-e/exp2.md) · [`fabs`](../f-n/fabs.md) · [`floatPower`](../f-n/floatPower.md) · [`hypotElementwise`](../f-n/hypotElementwise.md) · [`i0`](../f-n/i0.md) · [`ln0`](../f-n/ln0.md)
<!-- END GENERATED -->

Absolute value that accepts only real values, including real-valued `Complex` inputs.

## Details

- `realAbs(x)` returns the magnitude of a real number, `bigint`, `Fraction`, or `BigNumber`.
- A `Complex` with zero imaginary part returns `abs(re)` as a number.
- A `Complex` with a non-zero imaginary part throws `RangeError`.

## Examples

### Basic Examples

```ts
realAbs(-3.5); // => 3.5
realAbs(new Complex(-3, 0)); // => 3
```

### Scope

```ts
realAbs([-1, 2]); // => [1, 2]
```

### Properties and Relations

```ts
realAbs(-7n); // => 7n
```

## See Also

[`abs`](../../arith-dispatch/a-l/abs.md), [`fabs`](../f-n/fabs.md), and [`realSign`](realSign.md).
