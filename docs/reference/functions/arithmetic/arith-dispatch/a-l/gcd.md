# gcd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/rounding-modular.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/rounding-modular.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
gcd(a: number, b: number, ...rest: number[]): number
gcd(a: bigint, b: bigint, ...rest: bigint[]): bigint
gcd(a: BigNumber, b: BigNumber, ...rest: BigNumber[]): BigNumber
gcd(a: Fraction, b: Fraction, ...rest: Fraction[]): Fraction
gcd(...args: unknown[]): unknown
```

**See Also:** [`ceil`](ceil.md) · [`fix`](fix.md) · [`floor`](floor.md) · [`floorDivide`](floorDivide.md) · [`lcm`](lcm.md) · [`mod`](../m-s/mod.md) · [`norm`](../m-s/norm.md) · [`round`](../m-s/round.md)
<!-- END GENERATED -->

Greatest common divisor of integers.

## Details

- `gcd(a, b, ...)` accepts integers and folds pairwise; a non-integer number throws `Error`.
- `gcd(vector)` reduces a one-dimensional array; a matrix with two or more dimensions throws `TypeError`.
- Arrays and matrices with two operands map element-wise.

## Examples

### Basic Examples

```ts
gcd(8, 12); // => 4
gcd(25, 15, -10); // => 5
```

### Scope

```ts
gcd([8, -4], [12, 6]); // => [4, 2]
```

### Properties and Relations

```ts
gcd(8n, 12n); // => 4n
```

## See Also

[`lcm`](lcm.md), [`xgcd`](../../arith-factories/x/xgcd.md), [`mod`](../m-s/mod.md), and [`quotient`](../../ufuncs/p-s/quotient.md).
