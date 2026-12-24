# paretoFront

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/pareto-front.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/pareto-front.ts)

**Surfaces:** functions export

**Usage**

```ts
paretoFront<T>(candidates: readonly FrontCandidate<T>[]): FrontCandidate<T>[]
```

**See Also:** [`scoreFront`](scoreFront.md) · [`selectFrontModel`](selectFrontModel.md)
<!-- END GENERATED -->

Pareto hall of fame: one survivor per complexity level, best loss each.

## Details

- Input is `FrontCandidate<T>[]` (`{ loss, complexity, item }`); the front keeps every candidate that no smaller-loss candidate at lower-or-equal complexity dominates, one row per complexity class, in ascending complexity.
- `item` is opaque and is not inspected; `T` may be anything (a tree, a string, an index).
- The function never throws and never reorders the caller's array — it returns a new array.

## Examples

### Basic Examples

```ts
const front = paretoFront([
  { loss: 2, complexity: 1, item: 'A' },
  { loss: 1, complexity: 2, item: 'B' },
  { loss: 3, complexity: 5, item: 'C' },
]);
front.map((r) => r.item).join(','); // => 'A,B'
const front2 = paretoFront([
  { loss: 2, complexity: 1, item: 'A' },
  { loss: 1, complexity: 2, item: 'B' },
  { loss: 3, complexity: 5, item: 'C' },
  { loss: 0.1, complexity: 3, item: 'D' },
]);
front2.length; // => 3
```

## See Also

[`scoreFront`](scoreFront.md) ranks the front, and [`selectFrontModel`](selectFrontModel.md) picks one row.
