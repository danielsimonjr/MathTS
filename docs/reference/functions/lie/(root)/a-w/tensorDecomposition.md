# tensorDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-lie`](https://github.com/danielsimonjr/MathTS/blob/main/lie/README.md)

**Source:** [`lie/src/representations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/lie/src/representations.ts)

**Surfaces:** package root

**Usage**

```ts
tensorDecomposition(type: string, left: Weight, right: Weight): WeightTerm[]
```

**See Also:** [`branchCharacter`](branchCharacter.md) · [`casimirEigenvalue`](casimirEigenvalue.md) · [`lieCharacter`](lieCharacter.md) · [`quantumDimension`](quantumDimension.md) · [`weylDimension`](weylDimension.md)
<!-- END GENERATED -->

Decompose a tensor product into irreducible representations.

## Details

Supply two dominant highest weights in Dynkin labels for the same type. The smaller character is shifted by the other highest weight. Signed Weyl reflections combine terms in the dominant chamber.

## Examples

### Basic Examples

```ts
tensorDecomposition('A1', [1], [1]).map((t) => t.weight); // => [[2], [0]]
```

### Properties and Relations

The tensor square of the A₂ adjoint contains two copies of the adjoint.

```ts
const square = tensorDecomposition('A2', [1, 1], [1, 1]);
square.find((t) => t.weight.join() === '1,1').multiplicity; // => 2n
```
