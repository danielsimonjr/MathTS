# smallerEq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/comparison.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/comparison.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
smallerEq(args_0: BigNumber, args_1: BigNumber): boolean
smallerEq(args_0: Fraction, args_1: Fraction): boolean
smallerEq(args_0: bigint, args_1: bigint): boolean
smallerEq(args_0: number, args_1: number): boolean
smallerEq(...args: unknown[]): boolean
```

**See Also:** [`compare`](../a-l/compare.md) · [`equal`](../a-l/equal.md) · [`larger`](../a-l/larger.md) · [`largerEq`](../a-l/largerEq.md) · [`max`](max.md) · [`min`](min.md) · [`smaller`](smaller.md)
<!-- END GENERATED -->

Test whether `a <= b` with tolerance-aware numeric comparison.

## Details

- `smallerEq(a, b)` returns `true` when `a` is less than or equal to `b`.
- Numbers and `BigNumber`s within the active tolerance are treated as equal, so the result is `true`.
- Arrays and matrices compare element-wise.

## Examples

### Basic Examples

```ts
smallerEq(2, 2); // => true
smallerEq(2, 1); // => false
```

### Scope

```ts
smallerEq([1, 2], [2, 1]); // => [true, false]
```

### Properties and Relations

```ts
smallerEq(1 + 1e-13, 1); // => true
```

## See Also

[`smaller`](smaller.md), [`largerEq`](../a-l/largerEq.md), [`compare`](../a-l/compare.md), and [`equal`](../a-l/equal.md).
