# KnapsackSolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/integer-programs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/integer-programs.ts)

**Surfaces:** functions export

**Usage**

```ts
KnapsackSolve(items: ReadonlyArray<number | KnapsackItem>, capacity: number | readonly number[]): number[]
```

**See Also:** [`FrobeniusSolve`](../f-h/FrobeniusSolve.md)
<!-- END GENERATED -->

Choose item counts that maximize total payoff without exceeding the capacity.

## Details

- `KnapsackSolve(items, capacity)` returns the count of each item in an optimal unbounded knapsack solution.
- An item can be a number `c`, meaning payoff and cost `c`, or `[payoff, cost]` with unlimited count, or `[payoff, cost, max]` with a count limit.
- Several cost constraints are given as a cost list per item and a capacity list; integer costs use dynamic programming and other costs use exact branch-and-bound.
- Negative payoff or cost throws, and a zero-cost item with positive payoff must have a finite count limit.

## Examples

### Basic Examples

```ts
KnapsackSolve(
  [
    [60, 10, 1],
    [100, 20, 1],
    [120, 30, 1],
  ],
  50
); // => [0, 1, 1]
KnapsackSolve([], 10); // => []
```

### Scope

```ts
KnapsackSolve(
  [
    [2, 1],
    [3, 2],
  ],
  4
); // => [4, 0]
```

## See Also

[`FrobeniusSolve`](../f-h/FrobeniusSolve.md) for exact-cost solutions and [`linearDiophantine`](linearDiophantine.md) for a single linear constraint.
