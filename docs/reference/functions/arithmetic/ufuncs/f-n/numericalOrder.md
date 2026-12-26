# numericalOrder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/bits-and-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/bits-and-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
numericalOrder(args_0: BigNumber, args_1: BigNumber): number
numericalOrder(args_0: Complex, args_1: Complex): number
numericalOrder(args_0: Complex, args_1: number): number
numericalOrder(args_0: Fraction, args_1: Fraction): number
numericalOrder(args_0: bigint, args_1: bigint): number
numericalOrder(args_0: number, args_1: Complex): number
numericalOrder(args_0: number, args_1: number): number
numericalOrder(...args: unknown[]): number
```

**See Also:** [`bitget`](../a-e/bitget.md) · [`bitset`](../a-e/bitset.md) · [`bitwiseCount`](../a-e/bitwiseCount.md) · [`boole`](../a-e/boole.md) · [`cantorStaircase`](../a-e/cantorStaircase.md) · [`functionInjective`](functionInjective.md) · [`functionSign`](functionSign.md) · [`heaviside`](heaviside.md)
<!-- END GENERATED -->

Canonical numerical ordering of two real or complex values.

## Details

- `numericalOrder(a, b)` returns `1` when `a < b`, `0` when equal, and `-1` when `a > b`.
- The sign convention is opposite to `compare`.
- `Complex` values compare lexicographically by `(re, im)`; `NaN` operands return `NaN`.

## Examples

### Basic Examples

```ts
numericalOrder(1, 2); // => 1
numericalOrder(2, 2); // => 0
numericalOrder(3, 2); // => -1
```

### Scope

```ts
numericalOrder(new Complex(1, 2), new Complex(1, 3)); // => 1
```

### Properties and Relations

```ts
numericalOrder(1n, 2n); // => 1
```

## See Also

[`compare`](../../arith-dispatch/a-l/compare.md), [`smaller`](../../arith-dispatch/m-s/smaller.md), and [`larger`](../../arith-dispatch/a-l/larger.md).
