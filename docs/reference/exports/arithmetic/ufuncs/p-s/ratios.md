# ratios

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/bits-and-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/bits-and-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
ratios(list: unknown, k?: number): unknown[] | Float64Array
```

**See Also:** [`bitget`](../a-e/bitget.md) · [`bitset`](../a-e/bitset.md) · [`bitwiseCount`](../a-e/bitwiseCount.md) · [`boole`](../a-e/boole.md) · [`cantorStaircase`](../a-e/cantorStaircase.md) · [`functionInjective`](../f-n/functionInjective.md) · [`functionSign`](../f-n/functionSign.md) · [`heaviside`](../f-n/heaviside.md)
<!-- END GENERATED -->

Compute successive ratios of a sequence.

## Details

- `ratios(list)` returns `[list[1]/list[0], list[2]/list[1], ...]`.
- `ratios(list, k)` applies the ratio operation `k` times; `k = 0` returns a shallow copy.
- Inputs can be numbers, `BigNumber`s, `Fraction`s, or `Complex` values of one type.

## Examples

### Basic Examples

```ts
ratios([1, 2, 4, 8]); // => [2, 2, 2]
```

### Scope

```ts
ratios([1, 2, 6, 24], 2); // => [1.5, 1.3333333333333333]
ratios([1, 2, 3], 0); // => [1, 2, 3]
```

### Properties and Relations

```ts
ratios([5]); // => []
```

## See Also

[`differences`](../../../functions/typed/d-1/differences.md), [`quotient`](quotient.md), and [`divide`](../../arith-dispatch/a-l/divide.md).
