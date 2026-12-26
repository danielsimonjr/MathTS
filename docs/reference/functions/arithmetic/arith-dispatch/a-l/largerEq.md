# largerEq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/comparison.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/comparison.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
largerEq(args_0: BigNumber, args_1: BigNumber): boolean
largerEq(args_0: Fraction, args_1: Fraction): boolean
largerEq(args_0: bigint, args_1: bigint): boolean
largerEq(args_0: number, args_1: number): boolean
largerEq(...args: unknown[]): boolean
```

**See Also:** [`compare`](compare.md) · [`equal`](equal.md) · [`larger`](larger.md) · [`max`](../m-s/max.md) · [`min`](../m-s/min.md) · [`smaller`](../m-s/smaller.md) · [`smallerEq`](../m-s/smallerEq.md)
<!-- END GENERATED -->

Test whether `a >= b` with tolerance-aware numeric comparison.

## Details

- `largerEq(a, b)` returns `true` when `a` is greater than or equal to `b`.
- Numbers and `BigNumber`s within the active tolerance are treated as equal, so the result is `true`.
- Arrays and matrices compare element-wise.

## Examples

### Basic Examples

```ts
largerEq(2, 2); // => true
largerEq(1, 2); // => false
```

### Scope

```ts
largerEq([1, 2], [2, 1]); // => [false, true]
```

### Properties and Relations

```ts
largerEq(1 + 1e-13, 1); // => true
```

## See Also

[`larger`](larger.md), [`smallerEq`](../m-s/smallerEq.md), [`compare`](compare.md), and [`equal`](equal.md).
