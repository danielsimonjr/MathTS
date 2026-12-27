# xgcd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/integer/xgcd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/integer/xgcd.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
xgcd(args_0: BigNumber, args_1: BigNumber): [BigNumber, number | BigNumber, BigNumber]
xgcd(args_0: BigNumber, args_1: number): [BigNumber, number | BigNumber, BigNumber]
xgcd(args_0: Fraction, args_1: Fraction): [Fraction, number | Fraction, Fraction]
xgcd(args_0: bigint, args_1: bigint): [bigint, bigint, bigint]
xgcd(args_0: bigint, args_1: number): [bigint, bigint, bigint]
xgcd(args_0: number, args_1: BigNumber): [BigNumber, number | BigNumber, BigNumber]
xgcd(args_0: number, args_1: bigint): [bigint, bigint, bigint]
xgcd(args_0: number, args_1: number): [number, number, number]
xgcd(...args: unknown[]): [number, number, number] | [bigint, bigint, bigint] | [BigNumber, number | BigNumber, BigNumber] | [Fraction, number | Fraction, Fraction]
```

**See Also:** [`createXgcd`](../c-2/createXgcd.md)
<!-- END GENERATED -->

Extended greatest common divisor: `[g, x, y]` with `a*x + b*y = g`.

## Details

- `xgcd(a, b)` returns the gcd and its Bezout coefficients for integer operands.
- Number coefficients are exact up to `2^53`; a larger coefficient throws `RangeError` and suggests `bigint` or `BigNumber` operands.
- `bigint`, `BigNumber`, and `Fraction` operands return their own types.

## Examples

### Basic Examples

```ts
xgcd(8, 12); // => [4, -1, 1]
```

### Scope

```ts
xgcd(36163, 21199); // => [1247, -7, 12]
```

### Properties and Relations

```ts
xgcd(0, 0); // => [0, 0, 0]
```

## See Also

[`gcd`](../../arith-dispatch/a-l/gcd.md), [`lcm`](../../arith-dispatch/a-l/lcm.md), and [`createXgcd`](../c-2/createXgcd.md).
