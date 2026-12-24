# booleanConsecutiveFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/boolean-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/boolean-algebra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
booleanConsecutiveFunction(spec: number | readonly number[] | readonly (readonly number[])[], n: number): BooleanFunctionObject
```

**See Also:** [`booleanConvert`](booleanConvert.md) · [`booleanCountingFunction`](booleanCountingFunction.md) · [`booleanFunction`](booleanFunction.md) · [`booleanMaxterms`](booleanMaxterms.md) · [`booleanMinimize`](booleanMinimize.md) · [`booleanMinterms`](booleanMinterms.md) · [`booleanTable`](booleanTable.md) · [`booleanVariables`](booleanVariables.md)
<!-- END GENERATED -->

Build a Boolean function that detects runs of consecutive true inputs.

## Details

- `booleanConsecutiveFunction(k, n)` is true when some run of true inputs has length at least `k`.
- `[k]` tests for a longest run of exactly `k`; `[kMin, kMax]` for a range; `[[k1, k2, ...]]` for a set of allowed lengths.
- The result is a `BooleanFunctionObject` with `evaluate`, `truthTable`, and `toExpr`; `n` is limited to 20 variables.

## Examples

### Basic Examples

```ts
booleanConsecutiveFunction(2, 3).evaluate(true, true, false); // => true
booleanConsecutiveFunction([2], 3).evaluate(true, true, false); // => true
```

### Scope

```ts
booleanConsecutiveFunction([1, 2], 3).evaluate(true, false, true); // => true
```

## See Also

[`booleanCountingFunction`](booleanCountingFunction.md) for total counts, [`booleanFunction`](booleanFunction.md) for an arbitrary rule index, and [`booleanTable`](booleanTable.md) for the truth table.
