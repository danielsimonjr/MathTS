# getDependents

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/graph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/graph.ts)

**Surfaces:** package root

**Usage**

```ts
getDependents(graph: DependencyGraph, cellId: string): string[]
```

**See Also:** [`buildDependencyGraph`](buildDependencyGraph.md) · [`detectCycles`](detectCycles.md) · [`getAncestors`](getAncestors.md) · [`toDOT`](toDOT.md) · [`toMermaid`](toMermaid.md) · [`topologicalSort`](topologicalSort.md)
<!-- END GENERATED -->

Return every cell that transitively depends on a cell.

## Details

- `getDependents(graph, id)` walks the reverse edges from the cell and returns every reached id in breadth of traversal order — the direct dependents first, then their dependents.
- The walk carries a shared visited set, so a cell in the closure of two paths is listed once and a dependency cycle cannot make it loop.
- A cell id that is not in the graph returns `[]`. The cell itself is listed only when it is reachable from itself, that is, when it sits on a cycle.

## Examples

### Basic Examples

```ts
const graph = buildDependencyGraph([
  { id: 'a', type: 'code', content: '1' },
  { id: 'b', type: 'code', content: 'a', dependsOn: ['a'] },
  { id: 'c', type: 'code', content: 'b', dependsOn: ['b'] },
]);
getDependents(graph, 'a'); // => ['b', 'c']
```

### Scope

A direct dependent alone:

```ts
const graph = buildDependencyGraph([
  { id: 'a', type: 'code', content: '1' },
  { id: 'b', type: 'code', content: 'a', dependsOn: ['a'] },
]);
getDependents(graph, 'b'); // => []
```

An id that is not in the graph returns an empty list:

```ts
const graph = buildDependencyGraph([{ id: 'a', type: 'code', content: '1' }]);
getDependents(graph, 'z'); // => []
```

## See Also

[`getAncestors`](getAncestors.md) walks the dependency edges. [`removeCell`](removeCell.md) refuses a removal until the dependents are known. [`buildDependencyGraph`](buildDependencyGraph.md) builds the graph the walk reads.
