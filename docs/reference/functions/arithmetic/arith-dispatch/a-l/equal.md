# equal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/comparison.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/comparison.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
equal(args_0: BigNumber, args_1: BigNumber): boolean
equal(args_0: Complex, args_1: Complex): boolean
equal(args_0: Fraction, args_1: Fraction): boolean
equal(args_0: bigint, args_1: bigint): boolean
equal(args_0: number, args_1: number): boolean
equal(...args: unknown[]): boolean
```

**See Also:** [`compare`](compare.md) · [`larger`](larger.md) · [`largerEq`](largerEq.md) · [`max`](../m-s/max.md) · [`min`](../m-s/min.md) · [`smaller`](../m-s/smaller.md) · [`smallerEq`](../m-s/smallerEq.md)
<!-- END GENERATED -->

Tolerance-aware equality for scalars and collections.

## Details

- `equal(a, b)` returns a boolean for numbers, `bigint`, `Complex`, `Fraction`, `BigNumber`, and `Unit` operands.
- Number and `BigNumber` comparisons use the active `relTol` and `absTol`, so `equal(0.1 + 0.2, 0.3)` is true.
- Arrays and matrices compare element-wise.

## Examples

### Basic Examples

```ts
equal(0.1 + 0.2, 0.3); // => true
equal(1, 2); // => false
```

### Scope

```ts
equal([1, 2], [1, 2]); // => [true, true]
```

### Properties and Relations

```ts
equal(new Fraction(1, 2), new Fraction(2, 4)); // => true
```

## See Also

[`compare`](compare.md), [`smallerEq`](../m-s/smallerEq.md), [`largerEq`](largerEq.md), and [`unequal`](../../../functions/typed/u-v/unequal.md).
