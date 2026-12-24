# piecewiseExpand

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/boolean-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/boolean-algebra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
piecewiseExpand(expr: PiecewiseExpr, options?: PiecewiseExpandOptions): PiecewiseExpandResult
```

**See Also:** [`booleanConsecutiveFunction`](../a-b/booleanConsecutiveFunction.md) · [`booleanConvert`](../a-b/booleanConvert.md) · [`booleanCountingFunction`](../a-b/booleanCountingFunction.md) · [`booleanFunction`](../a-b/booleanFunction.md) · [`booleanMaxterms`](../a-b/booleanMaxterms.md) · [`booleanMinimize`](../a-b/booleanMinimize.md) · [`booleanMinterms`](../a-b/booleanMinterms.md) · [`booleanTable`](../a-b/booleanTable.md)
<!-- END GENERATED -->

Flatten nested piecewise expressions and expose a numeric evaluator.

## Details

- `piecewiseExpand(expr)` normalizes `Piecewise` trees and the operators `abs`, `sign`, `unitStep`, `min`, and `max` into a flat `pieces` list plus `defaultValue`.
- The result has `.evaluate(env)` for exact numerical evaluation and `.pieces` with the value and conditions of each branch.
- The `assumptions` option prunes branches that cannot satisfy the stated inequalities.

## Examples

### Basic Examples

```ts
piecewiseExpand({ op: 'abs', args: ['x'] }).evaluate({ x: -3 }); // => 3
piecewiseExpand({ op: 'sign', args: ['x'] }).evaluate({ x: 0 }); // => 0
```

### Scope

```ts
piecewiseExpand({ op: 'abs', args: ['x'] }, { assumptions: ['x >= 0'] }).pieces.length; // => 1
piecewiseExpand({ op: 'unitStep', args: ['x'] }).evaluate({ x: 2 }); // => 1
```

## See Also

[`booleanMinimize`](../a-b/booleanMinimize.md) for Boolean simplification and [`satisfiableQ`](../s-u/satisfiableQ.md) for testing whether a condition can hold.
