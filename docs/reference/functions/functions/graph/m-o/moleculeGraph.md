# moleculeGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/molecule-graph.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/molecule-graph.ts)

**Surfaces:** functions export

**Usage**

```ts
moleculeGraph(molecule: string | MoleculeSpec, options: MoleculeGraphOptions = {}): Graph
```

<!-- END GENERATED -->

Graph of a molecule: the atoms are the vertices and the bonds the edges.

## Details

- The molecule is a SMILES string or a list of atoms and bonds; atoms, charges, isotopes, hydrogen counts, bond orders, branches, ring closures and separate parts are read.
- A vertex carries `element` (also as `label`), `charge`, `aromatic`, `hydrogens` and, when given, `isotope`; an edge carries `order`, which is `1.5` for an aromatic bond.
- Stereochemistry marks are accepted and do not appear in the graph, and compound names are not supported.
- An invalid SMILES string throws `SyntaxError`.

## Examples

### Basic Examples

```ts
numEdges(moleculeGraph('CCO')); // => 2
moleculeGraph('CCO').nodes.map((n) => n.attributes.label); // => ["C","C","O"]
numNodes(moleculeGraph('c1ccccc1')); // => 6
```

### Scope

Hydrogen atoms get a vertex only when the option asks for them:

```ts
numNodes(moleculeGraph('CCO', { includeHydrogens: true })); // => 9
```

## See Also

[`graphAutomorphismGroup`](../g-1/graphAutomorphismGroup.md), [`incidenceGraph`](../i-1/incidenceGraph.md), [`morphologicalGraph`](morphologicalGraph.md).
