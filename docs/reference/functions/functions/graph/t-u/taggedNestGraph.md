# taggedNestGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/generated-graphs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/generated-graphs.ts)

**Surfaces:** functions export

**Usage**

```ts
taggedNestGraph<T>(functions: TaggedNestFunctions<T>, start: T | readonly T[], n: number, options: GeneratedGraphOptions<T> = {}): Graph
```

**See Also:** [`meshConnectivityGraph`](../m-o/meshConnectivityGraph.md) · [`nearestNeighborGraph`](../m-o/nearestNeighborGraph.md) · [`nestGraph`](../m-o/nestGraph.md) · [`relationGraph`](../p-r/relationGraph.md) · [`shortestPathFunction`](../s/shortestPathFunction.md) · [`vertexNormals`](../v-1/vertexNormals.md)
<!-- END GENERATED -->

Graph of the repeated application of several functions, with edges tagged by the function.

## Details

- A list of functions is tagged by position `0, 1, ...`, and an object of functions is tagged by its property names.
- Two edges between the same vertices with different tags are parallel edges, which [`edgeTags`](../e/edgeTags.md) reads.
- The graph is directed unless `options.directed` says otherwise.
- The graph is the [`nestGraph`](../m-o/nestGraph.md) of all functions together.

## Examples

### Basic Examples

```ts
edgeTags(taggedNestGraph({ double: (x) => 2 * x, next: (x) => x + 1 }, 1, 1)); // => ["double","next"]
```

## See Also

[`nestGraph`](../m-o/nestGraph.md), [`edgeTags`](../e/edgeTags.md), [`relationGraph`](../p-r/relationGraph.md).
