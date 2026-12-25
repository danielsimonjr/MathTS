# toMermaid

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/graph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/graph.ts)

**Surfaces:** package root

**Usage**

```ts
toMermaid(graph: DependencyGraph): string
```

**See Also:** [`buildDependencyGraph`](buildDependencyGraph.md) · [`detectCycles`](detectCycles.md) · [`getAncestors`](getAncestors.md) · [`getDependents`](getDependents.md) · [`toDOT`](toDOT.md) · [`topologicalSort`](topologicalSort.md)
<!-- END GENERATED -->

Render a dependency graph as a Mermaid `graph TD` source.

## Details

- `toMermaid(graph)` writes a `graph TD` block with one node line per cell and one edge line per dependency, from the dependency to the dependent.
- Every cell id is a validated identifier, so it is written verbatim as the node id and as its quoted label, and no cell content appears in the output.
- The output pairs with `toDOT`, which renders the same graph for Graphviz.

## Examples

### Basic Examples

```ts
const graph = buildDependencyGraph([
  { id: 'a', type: 'code', content: '1' },
  { id: 'b', type: 'code', content: 'a', dependsOn: ['a'] },
]);
toMermaid(graph); // => 'graph TD\n  a["a"]\n  b["b"]\n  a --> b'
```

### Scope

A graph with no edges renders the nodes alone:

```ts
const graph = buildDependencyGraph([{ id: 'a', type: 'code', content: '1' }]);
toMermaid(graph); // => 'graph TD\n  a["a"]'
```

## See Also

[`toDOT`](toDOT.md) renders the same graph for Graphviz. [`buildDependencyGraph`](buildDependencyGraph.md) builds the graph.
