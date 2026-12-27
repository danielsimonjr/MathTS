# compare

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/comparison.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/comparison.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
compare(args_0: BigNumber, args_1: BigNumber): number | BigNumber
compare(args_0: Fraction, args_1: Fraction): number | Fraction
compare(args_0: bigint, args_1: bigint): number | bigint
compare(args_0: number, args_1: number): number
compare(...args: unknown[]): number | bigint | BigNumber | Fraction
```

**See Also:** [`equal`](equal.md) · [`larger`](larger.md) · [`largerEq`](largerEq.md) · [`max`](../m-s/max.md) · [`min`](../m-s/min.md) · [`smaller`](../m-s/smaller.md) · [`smallerEq`](../m-s/smallerEq.md)
<!-- END GENERATED -->

Compare two values and return `-1`, `0`, or `1`.

## Details

- `compare(a, b)` returns `-1` when `a < b`, `0` when equal within tolerance, and `1` when `a > b`.
- A `NaN` compares as `-1`, matching mathjs.
- Arrays and matrices compare element-wise.

## Examples

### Basic Examples

```ts
compare(1, 2); // => -1
compare(2, 1); // => 1
compare(1, 1); // => 0
```

### Scope

```ts
compare([1, 2], [1, 3]); // => [0, -1]
```

### Properties and Relations

```ts
compare(1n, 2n); // => -1
```

## See Also

[`equal`](equal.md), [`smaller`](../m-s/smaller.md), [`larger`](larger.md), and [`numericalOrder`](../../ufuncs/f-n/numericalOrder.md).
