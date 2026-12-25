# butterflyGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-generators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-generators.ts)

**Surfaces:** functions export

**Usage**

```ts
butterflyGraph(n: number, base: number = 2, options: FamilyGraphOptions = {}): Graph
```

**See Also:** [`buckyballGraph`](buckyballGraph.md) · [`cayleyGraph`](../c/cayleyGraph.md) · [`circulantGraph`](../c/circulantGraph.md) · [`completeGraph`](../c/completeGraph.md) · [`completeKaryTree`](../c/completeKaryTree.md) · [`cycleGraph`](../c/cycleGraph.md) · [`deBruijnGraph`](../d/deBruijnGraph.md) · [`randomGraph`](../p-r/randomGraph.md)
<!-- END GENERATED -->

Construct the base-`base` order-`n` butterfly network.

## Details

- Holds `(n + 1) * base^n` vertices, one per `(word, level)` pair, and `n * base^(n + 1)` edges.
- An edge joins `(w, i)` to `(w', i + 1)` whenever the two words agree on every digit except possibly digit `i`.
- `n` and `base` must be positive integers, and `base` must be at least 2; the vertex and edge counts must stay in the safe-integer range.
- `options.directed` builds a [`digraph`](../d/digraph.md).

## Examples

### Basic Examples

```ts
const b = butterflyGraph(2);
numNodes(b); // => 12
numEdges(b); // => 16
```

## See Also

[`deBruijnGraph`](../d/deBruijnGraph.md), [`hypercubeGraph`](../h/hypercubeGraph.md).
