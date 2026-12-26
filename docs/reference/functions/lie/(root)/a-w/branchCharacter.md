# branchCharacter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-lie`](https://github.com/danielsimonjr/MathTS/blob/main/lie/README.md)

**Source:** [`lie/src/representations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/lie/src/representations.ts)

**Surfaces:** package root

**Usage**

```ts
branchCharacter(type: string, highest: Weight, target: string, nodes: Weight): WeightTerm[]
```

**See Also:** [`casimirEigenvalue`](casimirEigenvalue.md) · [`lieCharacter`](lieCharacter.md) · [`quantumDimension`](quantumDimension.md) · [`tensorDecomposition`](tensorDecomposition.md) · [`weylDimension`](weylDimension.md)
<!-- END GENERATED -->

Restrict an irreducible representation to a connected Dynkin subdiagram.

## Details

List the one-based source nodes in the numbering of the target. The selected Cartan submatrix must match exactly. The result omits the central torus and lists target highest weights with multiplicities.

## Examples

### Basic Examples

```ts
branchCharacter('A2', [1, 0], 'A1', [1]).map((t) => t.weight); // => [[1], [0]]
```

### Properties and Relations

The trivial representation remains trivial under restriction.

```ts
branchCharacter('B3', [0, 0, 0], 'B2', [2, 3]); // => [{ weight: [0, 0], multiplicity: 1n }]
```
