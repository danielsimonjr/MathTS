# weylDimension

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-lie`](https://github.com/danielsimonjr/MathTS/blob/main/lie/README.md)

**Source:** [`lie/src/representations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/lie/src/representations.ts)

**Surfaces:** package root

**Usage**

```ts
weylDimension(type: string, highest: Weight): bigint
```

**See Also:** [`branchCharacter`](branchCharacter.md) · [`casimirEigenvalue`](casimirEigenvalue.md) · [`lieCharacter`](lieCharacter.md) · [`quantumDimension`](quantumDimension.md) · [`tensorDecomposition`](tensorDecomposition.md)
<!-- END GENERATED -->

Compute the exact dimension of an irreducible highest-weight representation.

## Details

The weight is a list of nonnegative integral Dynkin labels in Bourbaki order. The Weyl formula uses a product over positive coroots. The output remains exact even when it exceeds the safe integer range.

## Examples

### Basic Examples

```ts
weylDimension('E8', [0, 0, 0, 0, 0, 0, 0, 1]); // => 248n
```

### Properties and Relations

For type A₁ the highest label is twice the spin. The dimension is one more than the label.

```ts
[0, 1, 2, 3].map((m) => weylDimension('A1', [m])); // => [1n, 2n, 3n, 4n]
```
