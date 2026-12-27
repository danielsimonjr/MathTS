# sumNumberLeaves

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/ordered-reductions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/ordered-reductions.ts)

**Surfaces:** package root

**Usage**

```ts
sumNumberLeaves(items: unknown[]): number
```

**See Also:** [`countNumberLeaves`](countNumberLeaves.md) · [`foldNumberLeaves`](foldNumberLeaves.md) · [`orderedSquaredDeviations`](orderedSquaredDeviations.md) · [`productNumberLeaves`](productNumberLeaves.md)
<!-- END GENERATED -->

Sums the numeric leaves of nested data in order, without flattening it first.

## Details

- Leaves are the numbers of `items`, however deeply the arrays nest; a flat array (the usual case) takes one loop without a closure.
- The fold keeps the input's operation order and signed zero, so the result matches a left-to-right `+` fold of the flattened values. An empty input returns `0`.
- A non-number, non-array leaf gives no value — the reduction kernels call it only on validated numeric data; see [`countNumberLeaves`](countNumberLeaves.md) for the negative count such data yields.

## Examples

### Basic Examples

```ts
sumNumberLeaves([1, [2, 3], [4, [5]]]); // => 15
sumNumberLeaves([]); // => 0
```

## See Also

[`productNumberLeaves`](productNumberLeaves.md) is the `*` fold and [`foldNumberLeaves`](foldNumberLeaves.md) takes any step function.
