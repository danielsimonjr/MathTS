# casimirEigenvalue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-lie`](https://github.com/danielsimonjr/MathTS/blob/main/lie/README.md)

**Source:** [`lie/src/representations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/lie/src/representations.ts)

**Surfaces:** package root

**Usage**

```ts
casimirEigenvalue(type: string, highest: Weight): Fraction
```

**See Also:** [`branchCharacter`](branchCharacter.md) · [`lieCharacter`](lieCharacter.md) · [`quantumDimension`](quantumDimension.md) · [`tensorDecomposition`](tensorDecomposition.md) · [`weylDimension`](weylDimension.md)
<!-- END GENERATED -->

Compute the quadratic Casimir on a highest-weight representation.

## Details

Long roots have squared length two. The result is the exact inner product of the highest weight with itself plus twice the Weyl vector, returned as a fraction.

## Examples

### Basic Examples

```ts
casimirEigenvalue('A1', [1]).toFraction(); // => '3/2'
```

### Properties and Relations

The Casimir on the adjoint representation equals twice the dual Coxeter number.

```ts
casimirEigenvalue('G2', [0, 1]).toFraction(); // => '8'
```
