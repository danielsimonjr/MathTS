# randomGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-generators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-generators.ts)

**Surfaces:** functions export

**Usage**

```ts
randomGraph(n: number, m: number, options?: RandomGraphOptions): Graph
randomGraph(spec: RandomGraphSpec, options?: RandomGraphOptions): Graph
randomGraph(nOrSpec: number | RandomGraphSpec, mOrOptions?: number | RandomGraphOptions, maybeOptions?: RandomGraphOptions): Graph
```

**See Also:** [`buckyballGraph`](../a-b/buckyballGraph.md) · [`butterflyGraph`](../a-b/butterflyGraph.md) · [`cayleyGraph`](../c/cayleyGraph.md) · [`circulantGraph`](../c/circulantGraph.md) · [`completeGraph`](../c/completeGraph.md) · [`completeKaryTree`](../c/completeKaryTree.md) · [`cycleGraph`](../c/cycleGraph.md) · [`deBruijnGraph`](../d/deBruijnGraph.md)
<!-- END GENERATED -->

Generate a seeded pseudo-random graph.

## Details

- `randomGraph(n, m, options?)` is the Erdős–Rényi $G(n, m)$ model with exactly `m` distinct edges.
- The specification form selects another model: `{ model: 'bernoulli', n, p }`, `{ model: 'barabasiAlbert', n, m }` or `{ model: 'wattsStrogatz', n, k, p }`; the model defaults to `'erdosRenyi'`.
- The generator uses the seeded RNG of `@danielsimonjr/mathts-core`, never `Math.random()`, so the same `seed` returns the same edges; the default seed is `0`.
- `options.rng` takes an explicit RNG instance and overrides `options.seed`; `options.directed` builds a [`digraph`](../d/digraph.md).
- A call form that does not match either shape throws `TypeError`.

## Examples

### Basic Examples

```ts
const g = randomGraph(6, 5, { seed: 7 });
numNodes(g); // => 6
numEdges(g); // => 5
```

### Properties and Relations

The same seed returns the same edge list:

```ts
const a = randomGraph(6, 5, { seed: 7 });
const b = randomGraph(6, 5, { seed: 7 });
JSON.stringify(edgeList(a)) === JSON.stringify(edgeList(b)); // => true
```

### Scope

```ts
const g = randomGraph({ model: 'bernoulli', n: 10, p: 0.5 }, { seed: 3 });
numNodes(g); // => 10
```

## See Also

[`graph`](../g-1/graph.md), [`completeGraph`](../c/completeGraph.md), [`starGraph`](../s/starGraph.md).
