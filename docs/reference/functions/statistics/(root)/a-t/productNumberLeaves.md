# productNumberLeaves

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/ordered-reductions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/ordered-reductions.ts)

**Surfaces:** package root

**Usage**

```ts
productNumberLeaves(items: unknown[]): number
```

**See Also:** [`countNumberLeaves`](countNumberLeaves.md) · [`foldNumberLeaves`](foldNumberLeaves.md) · [`orderedSquaredDeviations`](orderedSquaredDeviations.md) · [`sumNumberLeaves`](sumNumberLeaves.md)
<!-- END GENERATED -->

Multiplies the numeric leaves of nested data in order, without flattening it first.

## Details

- The `*` fold of [`foldNumberLeaves`](foldNumberLeaves.md) as its own loop; the first numeric leaf initializes the product, an empty input returns `1`.
- Leaves are the numbers of `items`, however deeply the arrays nest; a flat array takes one loop without a closure.

## Examples

### Basic Examples

```ts
productNumberLeaves([2, [3, 4], [5]]); // => 120
productNumberLeaves([]); // => 1
```

## See Also

[`sumNumberLeaves`](sumNumberLeaves.md) is the `+` fold and [`foldNumberLeaves`](foldNumberLeaves.md) takes any step function.
