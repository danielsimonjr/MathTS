# larger

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/comparison.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/comparison.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
larger(args_0: BigNumber, args_1: BigNumber): boolean
larger(args_0: Fraction, args_1: Fraction): boolean
larger(args_0: Fraction, args_1: number): boolean
larger(args_0: bigint, args_1: bigint): boolean
larger(args_0: bigint, args_1: number): boolean
larger(args_0: number, args_1: Fraction): boolean
larger(args_0: number, args_1: bigint): boolean
larger(args_0: number, args_1: number): boolean
larger(...args: unknown[]): boolean
```

**See Also:** [`compare`](compare.md) · [`equal`](equal.md) · [`largerEq`](largerEq.md) · [`max`](../m-s/max.md) · [`min`](../m-s/min.md) · [`smaller`](../m-s/smaller.md) · [`smallerEq`](../m-s/smallerEq.md)
<!-- END GENERATED -->

Test whether `a > b` with tolerance-aware numeric comparison.

## Details

- `larger(a, b)` returns `true` when `a` is strictly greater than `b`.
- Numbers and `BigNumber`s within the active tolerance are treated as equal, so the result is `false`.
- Arrays and matrices compare element-wise.

## Examples

### Basic Examples

```ts
larger(2, 1); // => true
larger(1, 2); // => false
```

### Scope

```ts
larger([1, 2], [2, 1]); // => [false, true]
```

### Properties and Relations

```ts
larger(1 + 1e-13, 1); // => false
```

## See Also

[`smaller`](../m-s/smaller.md), [`largerEq`](largerEq.md), [`compare`](compare.md), and [`equal`](equal.md).
