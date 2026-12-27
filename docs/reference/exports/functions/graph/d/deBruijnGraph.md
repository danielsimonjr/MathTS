# deBruijnGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-generators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-generators.ts)

**Surfaces:** functions export

**Usage**

```ts
deBruijnGraph(alphabetOrSize: number | readonly string[], n: number, options: DeBruijnGraphOptions = {}): Digraph
```

**See Also:** [`buckyballGraph`](../a-b/buckyballGraph.md) · [`butterflyGraph`](../a-b/butterflyGraph.md) · [`cayleyGraph`](../c/cayleyGraph.md) · [`circulantGraph`](../c/circulantGraph.md) · [`completeGraph`](../c/completeGraph.md) · [`completeKaryTree`](../c/completeKaryTree.md) · [`cycleGraph`](../c/cycleGraph.md) · [`randomGraph`](../p-r/randomGraph.md)
<!-- END GENERATED -->

Construct the $n$-dimensional De Bruijn graph over `m` symbols.

## Details

- Holds $m^n$ vertices, one per length-$n$ word over the alphabet, and $m^{n+1}$ directed edges; every vertex has in-degree `m` and out-degree `m`.
- A vertex name is the word itself, and its attributes keep the symbol array as `word`.
- `alphabetOrSize` is a symbol count or an array of distinct symbol strings; `n` is the word length and must be a positive integer.
- The result is always a [`digraph`](digraph.md); `options.shift` selects `'leftShift'` or `'rightShift'` for the edge construction.

## Examples

### Basic Examples

```ts
const d = deBruijnGraph(2, 3);
numNodes(d); // => 8
numEdges(d); // => 16
isDirectedGraph(d); // => true
```

### Scope

```ts
const d = deBruijnGraph(2, 3);
d.nodes[0].name; // => "000"
```

## See Also

[`butterflyGraph`](../a-b/butterflyGraph.md), [`digraph`](digraph.md).
