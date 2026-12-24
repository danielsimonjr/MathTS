# satisfiabilityInstances

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/boolean-satisfiability.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/boolean-satisfiability.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
satisfiabilityInstances(expr: BooleanExprInput, vars?: readonly string[], maxInstances: number | 'all' = 1): boolean[][]
```

**See Also:** [`majority`](../h-m/majority.md) · [`satisfiabilityCount`](satisfiabilityCount.md) · [`unateQ`](unateQ.md)
<!-- END GENERATED -->

List the truth assignments that satisfy a Boolean expression.

## Details

- `satisfiabilityInstances(expr, vars, maxInstances)` returns assignments in `booleanTable` order, from all-true down to all-false.
- The default `maxInstances` is 1; pass `'all'` for every model or an integer limit.
- An unsatisfiable expression gives `[]`; the variable order defaults to the variables of `expr`.

## Examples

### Basic Examples

```ts
satisfiabilityInstances('a ^ b', undefined, 'all'); // => [[true, false], [false, true]]
satisfiabilityInstances('a & !b', ['b', 'a'], 'all'); // => [[false, true]]
```

### Scope

```ts
satisfiabilityInstances('a', undefined, 0); // => []
satisfiabilityInstances(true); // => [[]]
```

## See Also

[`satisfiabilityCount`](satisfiabilityCount.md) for the number of models and [`booleanTable`](../a-b/booleanTable.md) for the same row order.
