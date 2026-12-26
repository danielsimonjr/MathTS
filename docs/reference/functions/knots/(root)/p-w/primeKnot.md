# primeKnot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/prime.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/prime.ts)

**Surfaces:** package root

**Usage**

```ts
primeKnot(name: string): PlanarDiagram
```

<!-- END GENERATED -->

Return a diagram of a named prime knot with at most eight crossings.

## Details

The table has 35 Rolfsen names, one per type up to reflection. The diagrams come from enumerating signed partner permutations. Independent checks compare Jones coefficients, determinant and signature against KnotInfo. Equal invariants alone cannot decide knot equivalence.

## Examples

### Basic Examples

```ts
primeKnotNames.length; // => 35
linkDeterminant(primeKnot('4_1')); // => 5n
```

### Properties and Relations

The table chooses the right-handed trefoil. Taking the mirror reverses the signature.

```ts
const trefoil = primeKnot('3_1');
linkSignature(trefoil); // => -2
linkSignature(mirrorDiagram(trefoil)); // => 2
```

## See Also

[`jonesPolynomial`](../a-m/jonesPolynomial.md) · [`linkDeterminant`](../a-m/linkDeterminant.md)
