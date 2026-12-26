# booleanFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/boolean-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/boolean-algebra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
booleanFunction(spec: number | bigint | readonly boolean[] | readonly (readonly [readonly boolean[], boolean])[], arity?: number): BooleanFunctionObject
```

**See Also:** [`booleanConsecutiveFunction`](booleanConsecutiveFunction.md) · [`booleanConvert`](booleanConvert.md) · [`booleanCountingFunction`](booleanCountingFunction.md) · [`booleanMaxterms`](booleanMaxterms.md) · [`booleanMinimize`](booleanMinimize.md) · [`booleanMinterms`](booleanMinterms.md) · [`booleanTable`](booleanTable.md) · [`booleanVariables`](booleanVariables.md)
<!-- END GENERATED -->

Construct a Boolean function from a rule index, truth table, or rule list.

## Details

- `booleanFunction(k, n)` selects the `n`-variable function whose rule index is `k`; bit `m` of `k` gives the output on binary input `m`.
- A `boolean[]` supplies truth values in Wolfram order, and an array of `[inputs, output]` pairs supplies a rule list.
- The result has `arity`, `index`, `evaluate`, `truthTable`, and `toExpr`; `arity` is required for an integer index.

## Examples

### Basic Examples

```ts
booleanFunction(30, 3).truthTable('ascending'); // => [false, true, true, true, true, false, false, false]
booleanFunction(30, 3).index; // => 30n
```

### Scope

```ts
booleanFunction([true, false, false, true]).truthTable(); // => [true, false, false, true]
```

### Properties and Relations

```ts
booleanFunction(30, 3).arity; // => 3
```

## See Also

[`booleanTable`](booleanTable.md) for the truth values, [`booleanConvert`](booleanConvert.md) for a normal form, and [`satisfiabilityCount`](../s-u/satisfiabilityCount.md) for the number of true rows.
