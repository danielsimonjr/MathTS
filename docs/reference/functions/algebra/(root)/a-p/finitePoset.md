# finitePoset

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/posets.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/posets.ts)

**Surfaces:** package root

**Usage**

```ts
finitePoset(size: number, relations: readonly (readonly [number, number])[]): FinitePoset
```

<!-- END GENERATED -->

Build a finite partial order from strict comparisons.

## Details

Use labels from zero through `size - 1` and specify the smaller element first in each pair. The size can range from 0 to 128. Cycles and self-comparisons are invalid. The Hasse diagram in `covers` omits redundant comparisons. Each rank increases by one across a cover, with minimum zero in each component. Inconsistent rank equations give `null`.

## Examples

### Basic Examples

```ts
const p = finitePoset(4, [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [0, 3],
]);
p.covers; // => [[0, 1], [0, 2], [1, 3], [2, 3]]
p.ranks; // => [0, 1, 1, 2]
p.moebius(0, 3); // => 1n
p.meet(1, 2); // => 0
p.join(1, 2); // => 3
```

### Properties and Relations

Two incomparable elements can occur in either order in a linear extension. The enumeration limit defaults to 10,000 results and throws if an additional result exists.

```ts
const p = finitePoset(2, []);
p.leq(0, 0); // => true
p.meet(0, 1); // => null
p.linearExtensions(); // => [[0, 1], [1, 0]]
```

## See Also

[`topologicalSort`](../../../functions/typed/t-1/topologicalSort.md) · [`transitiveReductionGraph`](../../../functions/graph/t-u/transitiveReductionGraph.md)
