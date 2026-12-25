# vertexReplace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/vertex-accessors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/vertex-accessors.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexReplace(input: GraphInput, rules: readonly (readonly [GraphNodeRef, string])[] | Readonly<Record<string, string>>): Graph
```

**See Also:** [`hasVertex`](../h/hasVertex.md) · [`isVertexCover`](../i-2/isVertexCover.md) · [`isVertexWeightedGraph`](../i-2/isVertexWeightedGraph.md) · [`isWeightedGraph`](../i-2/isWeightedGraph.md) · [`setVertexCapacity`](../s/setVertexCapacity.md) · [`setVertexWeight`](../s/setVertexWeight.md) · [`vertexAdd`](../v-1/vertexAdd.md) · [`vertexCapacity`](../v-1/vertexCapacity.md)
<!-- END GENERATED -->

Rename vertices.

## Details

- `rules` is a list of `[vertex, new name]` pairs or an object that maps a name to a new name.
- The indices and the edges do not change; only the names differ.
- A vertex that does not exist, or two vertices that would get the same name, throws `RangeError`.

## Examples

### Basic Examples

```ts
vertexList(vertexReplace(pathGraph(['a', 'b']), { a: 'c' })); // => ["c","b"]
```

## See Also

[`indexGraph`](../i-1/indexGraph.md), [`vertexList`](../v-1/vertexList.md), [`reorderNodes`](../p-r/reorderNodes.md).
