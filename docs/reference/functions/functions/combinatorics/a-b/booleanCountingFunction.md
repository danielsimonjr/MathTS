# booleanCountingFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/boolean-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/boolean-algebra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
booleanCountingFunction(spec: number | readonly number[] | readonly (readonly number[])[], n: number): BooleanFunctionObject
```

**See Also:** [`booleanConsecutiveFunction`](booleanConsecutiveFunction.md) · [`booleanConvert`](booleanConvert.md) · [`booleanFunction`](booleanFunction.md) · [`booleanMaxterms`](booleanMaxterms.md) · [`booleanMinimize`](booleanMinimize.md) · [`booleanMinterms`](booleanMinterms.md) · [`booleanTable`](booleanTable.md) · [`booleanVariables`](booleanVariables.md)
<!-- END GENERATED -->

Build a symmetric Boolean function that counts true inputs.

## Details

- `booleanCountingFunction(k, n)` is true when at most `k` inputs are true.
- `[k]` means exactly `k`; `[kMin, kMax]` means a range; `[[k1, ...]]` means a set of counts.
- The result has `evaluate`, `truthTable`, and `toExpr`; `n` must be between 0 and 20.

## Examples

### Basic Examples

```ts
booleanCountingFunction([2], 3).evaluate(true, false, true); // => true
booleanCountingFunction(1, 3).evaluate(true, true, false); // => false
```

### Scope

```ts
booleanCountingFunction([[1, 3]], 3).evaluate(true, true, true); // => true
```

## See Also

[`booleanConsecutiveFunction`](booleanConsecutiveFunction.md) for runs, [`booleanFunction`](booleanFunction.md) for arbitrary rules, and [`satisfiabilityCount`](../s-u/satisfiabilityCount.md) for the number of true rows.
