# completeKaryTree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-generators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-generators.ts)

**Surfaces:** functions export

**Usage**

```ts
completeKaryTree(levels: number, k: number = 2, options: FamilyGraphOptions = {}): Graph
```

**See Also:** [`buckyballGraph`](../a-b/buckyballGraph.md) · [`butterflyGraph`](../a-b/butterflyGraph.md) · [`cayleyGraph`](cayleyGraph.md) · [`circulantGraph`](circulantGraph.md) · [`completeGraph`](completeGraph.md) · [`cycleGraph`](cycleGraph.md) · [`deBruijnGraph`](../d/deBruijnGraph.md) · [`randomGraph`](../p-r/randomGraph.md)
<!-- END GENERATED -->

Construct a complete $k$-ary tree with a given number of levels.

## Details

- `completeKaryTree(levels)` builds the binary tree with `levels` levels; `completeKaryTree(levels, k)` uses branching factor `k`.
- The vertex count is $(k^{levels} - 1)/(k - 1)$ for $k > 1$, and `levels` when $k = 1$ (a path).
- Both arguments must be positive integers, and the vertex count must stay in the safe-integer range.
- `options.directed` builds a [`digraph`](../d/digraph.md) oriented from parent to child.

## Examples

### Basic Examples

```ts
const t = completeKaryTree(3);
numNodes(t); // => 7
numEdges(t); // => 6
```

### Scope

```ts
const t = completeKaryTree(4, 3);
numNodes(t); // => 40
```

### Possible Issues

A branching factor of `1` gives a path, not a tree of one vertex per level below the root:

```ts
const t = completeKaryTree(5, 1);
numNodes(t); // => 5
```

## See Also

[`completeGraph`](completeGraph.md), [`cycleGraph`](cycleGraph.md), [`pathGraph`](../p-r/pathGraph.md).
