# toDOT

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/document/graph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/document/graph.ts)

**Surfaces:** package root

**Usage**

```ts
toDOT(graph: DependencyGraph): string
```

**See Also:** [`buildDependencyGraph`](buildDependencyGraph.md) · [`detectCycles`](detectCycles.md) · [`getAncestors`](getAncestors.md) · [`getDependents`](getDependents.md) · [`toMermaid`](toMermaid.md) · [`topologicalSort`](topologicalSort.md)
<!-- END GENERATED -->

Render a dependency graph as a Graphviz DOT source.

## Details

- `toDOT(graph)` writes a `digraph deps` block with one node line per cell and one edge line per dependency, from the dependency to the dependent.
- Every cell id is a validated identifier, so it is written verbatim as the node id and as its quoted label, and no cell content appears in the output.
- The output pairs with `toMermaid`, which renders the same graph for Mermaid.

## Examples

### Basic Examples

```ts
const graph = buildDependencyGraph([
  { id: 'a', type: 'code', content: '1' },
  { id: 'b', type: 'code', content: 'a', dependsOn: ['a'] },
]);
toDOT(graph); // => 'digraph deps {\n  a [label="a"];\n  b [label="b"];\n  a -> b;\n}'
```

### Scope

A graph with no edges renders the nodes alone:

```ts
const graph = buildDependencyGraph([{ id: 'a', type: 'code', content: '1' }]);
toDOT(graph); // => 'digraph deps {\n  a [label="a"];\n}'
```

## See Also

[`toMermaid`](toMermaid.md) renders the same graph for Mermaid. [`buildDependencyGraph`](buildDependencyGraph.md) builds the graph.
