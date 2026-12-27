# lcm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/rounding-modular.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/rounding-modular.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
lcm(args_0: BigNumber, args_1: BigNumber): BigNumber
lcm(args_0: Fraction, args_1: Fraction): FractionParts
lcm(args_0: Fraction, args_1: number): Fraction
lcm(args_0: bigint, args_1: bigint): bigint
lcm(args_0: number, args_1: Fraction): Fraction
lcm(args_0: number, args_1: number): number
lcm(...args: unknown[]): unknown
```

**See Also:** [`ceil`](ceil.md) · [`fix`](fix.md) · [`floor`](floor.md) · [`floorDivide`](floorDivide.md) · [`gcd`](gcd.md) · [`mod`](../m-s/mod.md) · [`norm`](../m-s/norm.md) · [`round`](../m-s/round.md)
<!-- END GENERATED -->

Least common multiple of integers.

## Details

- `lcm(a, b, ...)` accepts integers and folds pairwise; a non-integer number throws `Error`.
- The result is `abs(a * b) / gcd(a, b)`; if either operand is zero, the result is zero.
- Arrays and matrices with two operands map element-wise.

## Examples

### Basic Examples

```ts
lcm(4, 6); // => 12
lcm(6, 21, 5); // => 210
```

### Scope

```ts
lcm([4, 6], [6, 21]); // => [12, 42]
```

### Properties and Relations

```ts
lcm(4n, 6n); // => 12n
```

## See Also

[`gcd`](gcd.md), [`xgcd`](../../arith-factories/x/xgcd.md), [`mod`](../m-s/mod.md), and [`multiply`](../m-s/multiply.md).
