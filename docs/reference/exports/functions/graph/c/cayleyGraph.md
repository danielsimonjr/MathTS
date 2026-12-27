# cayleyGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-generators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-generators.ts)

**Surfaces:** functions export

**Usage**

```ts
cayleyGraph(spec: CayleyGroupSpec, options: CayleyGraphOptions = {}): Graph
```

**See Also:** [`buckyballGraph`](../a-b/buckyballGraph.md) · [`butterflyGraph`](../a-b/butterflyGraph.md) · [`circulantGraph`](circulantGraph.md) · [`completeGraph`](completeGraph.md) · [`completeKaryTree`](completeKaryTree.md) · [`cycleGraph`](cycleGraph.md) · [`deBruijnGraph`](../d/deBruijnGraph.md) · [`randomGraph`](../p-r/randomGraph.md)
<!-- END GENERATED -->

Construct the Cayley graph of a finite group.

## Details

- Accepts a named group — `{ group: 'cyclic', n }`, `{ group: 'dihedral', n }`, `{ group: 'symmetric', n }` or `{ group: 'abelian', orders }` — or explicit permutation generators `{ generators, maxOrder? }`.
- Vertices are the group elements, labelled by name; each edge carries `attributes.generator`, the index of the generator that produced it.
- The graph is directed by default, matching Mathematica `CayleyGraph`; `options.directed: false` builds an undirected graph.
- A permutation generator must be a 0-based permutation of the same degree, and `maxOrder` caps the generated group order at `10_000` by default.

## Examples

### Basic Examples

```ts
const c = cayleyGraph({ group: 'cyclic', n: 4 });
numNodes(c); // => 4
numEdges(c); // => 4
isDirectedGraph(c); // => true
```

### Scope

The symmetric group on three letters has six elements:

```ts
const s = cayleyGraph({ group: 'symmetric', n: 3 }, { directed: false });
numNodes(s); // => 6
numEdges(s); // => 9
```

## See Also

[`circulantGraph`](circulantGraph.md), [`deBruijnGraph`](../d/deBruijnGraph.md), [`graphAutomorphismGroup`](../g-1/graphAutomorphismGroup.md).
