# nestGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/generated-graphs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/generated-graphs.ts)

**Surfaces:** functions export

**Usage**

```ts
nestGraph<T>(f: (value: T) => T | readonly T[], start: T | readonly T[], n: number, options: GeneratedGraphOptions<T> = {}): Graph
```

**See Also:** [`meshConnectivityGraph`](meshConnectivityGraph.md) · [`nearestNeighborGraph`](nearestNeighborGraph.md) · [`relationGraph`](../p-r/relationGraph.md) · [`shortestPathFunction`](../s/shortestPathFunction.md) · [`taggedNestGraph`](../t-u/taggedNestGraph.md) · [`vertexNormals`](../v-1/vertexNormals.md)
<!-- END GENERATED -->

Graph of the repeated application of a function.

## Details

- An edge leads from `x` to every value of `f(x)`, for `n` applications.
- A vertex is named by its key and carries the value in `attributes.value`; the vertices follow the order of discovery.
- The graph is directed unless `options.directed` says otherwise, and `options` also sets vertex identity.
- A function that doubles and increments from `1` reaches seven vertices at two steps.

## Examples

### Basic Examples

```ts
numNodes(nestGraph((x) => [2 * x, 2 * x + 1], 1, 2)); // => 7
```

## See Also

[`taggedNestGraph`](../t-u/taggedNestGraph.md), [`relationGraph`](../p-r/relationGraph.md), [`treeGraph`](../t-u/treeGraph.md).
