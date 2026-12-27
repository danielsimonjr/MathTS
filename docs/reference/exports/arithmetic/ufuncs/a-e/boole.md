# boole

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/bits-and-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/bits-and-predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
boole(args_0: boolean): number
boole(...args: unknown[]): unknown
```

**See Also:** [`bitget`](bitget.md) · [`bitset`](bitset.md) · [`bitwiseCount`](bitwiseCount.md) · [`cantorStaircase`](cantorStaircase.md) · [`functionInjective`](../f-n/functionInjective.md) · [`functionSign`](../f-n/functionSign.md) · [`heaviside`](../f-n/heaviside.md) · [`numericalOrder`](../f-n/numericalOrder.md)
<!-- END GENERATED -->

Convert a Boolean value to `1` or `0`.

## Details

- `boole(true)` returns `1` and `boole(false)` returns `0`.
- Arrays and dense matrices map element-wise.
- A sparse matrix stores the result as `0` or `1`; its entries read as booleans by truth value.

## Examples

### Basic Examples

```ts
boole(true); // => 1
boole(false); // => 0
```

### Scope

```ts
boole([true, false]); // => [1, 0]
```

### Properties and Relations

```ts
boole([true, true, false]).reduce((a, b) => a + b, 0); // => 2
```

## See Also

[`unitize`](../t-v/unitize.md), [`heaviside`](../f-n/heaviside.md), and [`boolean`](../../../functions/factories/a-c/boolean.md).
