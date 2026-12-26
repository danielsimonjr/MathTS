# getAncestors

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/graph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/graph.ts)

**Surfaces:** package root

**Usage**

```ts
getAncestors(graph: DependencyGraph, id: string): string[]
```

**See Also:** [`buildDependencyGraph`](buildDependencyGraph.md) · [`detectCycles`](detectCycles.md) · [`getDependents`](getDependents.md) · [`toDOT`](toDOT.md) · [`toMermaid`](toMermaid.md)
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

### Applications

Build a partial run for a cell that uses two results from the same input. The shared input appears once, and the unrelated cell is omitted.

```ts
const graph = buildDependencyGraph([
  { id: 'base', type: 'code', content: '2' },
  { id: 'left', type: 'code', content: 'base + 1', dependsOn: ['base'] },
  { id: 'right', type: 'code', content: 'base * 2', dependsOn: ['base'] },
  { id: 'unused', type: 'code', content: '0' },
  { id: 'total', type: 'code', content: 'left + right', dependsOn: ['left', 'right'] },
]);
getAncestors(graph, 'total'); // => ['base', 'left', 'right', 'total']
```

## See Also

[`getDependents`](getDependents.md) walks the graph in the other direction. [`buildDependencyGraph`](buildDependencyGraph.md) builds the graph the walk reads.
