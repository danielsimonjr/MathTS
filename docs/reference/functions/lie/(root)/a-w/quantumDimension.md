# quantumDimension

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-lie`](https://github.com/danielsimonjr/MathTS/blob/main/lie/README.md)

**Source:** [`lie/src/representations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/lie/src/representations.ts)

**Surfaces:** package root

**Usage**

```ts
quantumDimension(type: string, highest: Weight): LaurentPolynomial
```

**See Also:** [`branchCharacter`](branchCharacter.md) · [`casimirEigenvalue`](casimirEigenvalue.md) · [`lieCharacter`](lieCharacter.md) · [`tensorDecomposition`](tensorDecomposition.md) · [`weylDimension`](weylDimension.md)
<!-- END GENERATED -->

Evaluate the quantum Weyl dimension as a Laurent polynomial in q.

## Details

Short roots have squared length two. The formula uses symmetric quantum integers and exact division. The sum of the uncancelled indices greater than one is limited to 512.

## Examples

### Basic Examples

```ts
const p = quantumDimension('A1', [2]);
p.terms.map((t) => t[0][0]); // => [2, 0, -2]
```

### Properties and Relations

At q equal to one, summing coefficients recovers the ordinary dimension.

```ts
const p = quantumDimension('A2', [1, 1]);
p.terms.reduce((s, t) => s + t[1].numerator, 0n); // => 8n
```

### Neat Examples

For type A₁ the quantum dimension at highest weight m is the
[`quantumInteger`](../../../algebra/%28root%29/q-t/quantumInteger.md) of m + 1. Compare the Laurent polynomials at m = 3.

```ts
const d = quantumDimension('A1', [3]);
formatLaurent(d); // => 'q^3 + q + q^-1 + q^-3'
formatLaurent(d) === formatLaurent(quantumInteger(4)); // => true
```
