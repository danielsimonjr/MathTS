# lieCharacter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-lie`](https://github.com/danielsimonjr/MathTS/blob/main/lie/README.md)

**Source:** [`lie/src/representations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/lie/src/representations.ts)

**Surfaces:** package root

**Usage**

```ts
lieCharacter(type: string, highest: Weight): WeightTerm[]
```

**See Also:** [`branchCharacter`](branchCharacter.md) · [`casimirEigenvalue`](casimirEigenvalue.md) · [`quantumDimension`](quantumDimension.md) · [`tensorDecomposition`](tensorDecomposition.md) · [`weylDimension`](weylDimension.md)
<!-- END GENERATED -->

Enumerate weights and their multiplicities in an irreducible character.

## Details

Enter the dominant highest weight in Dynkin labels. The algorithm follows strings of simple roots and uses Freudenthal recursion in increasing distance below the highest weight. The computation allows up to 10,000 weights.

## Examples

### Basic Examples

```ts
lieCharacter('A1', [2]).map((t) => t.weight); // => [[2], [0], [-2]]
```

### Properties and Relations

The zero weight has multiplicity two in the adjoint representation of A₂.

```ts
const adj = lieCharacter('A2', [1, 1]);
adj.find((t) => t.weight.every((x) => x === 0)).multiplicity; // => 2n
```
