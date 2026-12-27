# smaller

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/comparison.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/comparison.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
smaller(args_0: BigNumber, args_1: BigNumber): boolean
smaller(args_0: Fraction, args_1: Fraction): boolean
smaller(args_0: Fraction, args_1: number): boolean
smaller(args_0: bigint, args_1: bigint): boolean
smaller(args_0: number, args_1: Fraction): boolean
smaller(args_0: number, args_1: number): boolean
smaller(...args: unknown[]): boolean
```

**See Also:** [`compare`](../a-l/compare.md) · [`equal`](../a-l/equal.md) · [`larger`](../a-l/larger.md) · [`largerEq`](../a-l/largerEq.md) · [`max`](max.md) · [`min`](min.md) · [`smallerEq`](smallerEq.md)
<!-- END GENERATED -->

Test whether `a < b` with tolerance-aware numeric comparison.

## Details

- `smaller(a, b)` returns `true` when `a` is strictly less than `b`.
- Numbers and `BigNumber`s within the active tolerance are treated as equal, so the result is `false`.
- Arrays and matrices compare element-wise.

## Examples

### Basic Examples

```ts
smaller(1, 2); // => true
smaller(2, 1); // => false
```

### Scope

```ts
smaller([1, 2], [2, 1]); // => [true, false]
```

### Properties and Relations

```ts
smaller(1 + 1e-13, 1); // => false
```

## See Also

[`larger`](../a-l/larger.md), [`smallerEq`](smallerEq.md), [`compare`](../a-l/compare.md), and [`equal`](../a-l/equal.md).
