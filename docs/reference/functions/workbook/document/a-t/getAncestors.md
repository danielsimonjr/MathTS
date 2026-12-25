# getAncestors

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/graph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/graph.ts)

**Surfaces:** package root

**Usage**

```ts
getAncestors(graph: DependencyGraph, id: string): string[]
```

**See Also:** [`buildDependencyGraph`](buildDependencyGraph.md) · [`detectCycles`](detectCycles.md) · [`getDependents`](getDependents.md) · [`toDOT`](toDOT.md) · [`toMermaid`](toMermaid.md) · [`topologicalSort`](topologicalSort.md)
<!-- END GENERATED -->

Return the ancestor closure of a cell: the cell and everything it depends on.

## Details

- `getAncestors(graph, id)` walks the dependency edges from the cell and returns every reached id, including the cell itself, in execution order — a runnable sequence with the dependencies first.
- The walk carries a visited set, so a dependency cycle cannot make it loop.
- A cell id that is not in the graph returns `[]`.

## Examples

### Basic Examples

```ts
const graph = buildDependencyGraph([
  { id: 'a', type: 'code', content: '1' },
  { id: 'b', type: 'code', content: 'a', dependsOn: ['a'] },
  { id: 'c', type: 'code', content: 'b', dependsOn: ['b'] },
]);
getAncestors(graph, 'c'); // => ['a', 'b', 'c']
```

### Scope

A cell with no dependencies has itself alone as the closure:

```ts
const graph = buildDependencyGraph([
  { id: 'a', type: 'code', content: '1' },
  { id: 'b', type: 'code', content: 'a', dependsOn: ['a'] },
]);
getAncestors(graph, 'a'); // => ['a']
```

An id that is not in the graph returns an empty list:

```ts
const graph = buildDependencyGraph([{ id: 'a', type: 'code', content: '1' }]);
getAncestors(graph, 'z'); // => []
```

## See Also

[`getDependents`](getDependents.md) walks the graph in the other direction. [`topologicalSort`](topologicalSort.md) orders every cell, not one closure. [`buildDependencyGraph`](buildDependencyGraph.md) builds the graph the walk reads.
