# khovanovHomology

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/khovanov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/khovanov.ts)

**Surfaces:** package root

**Usage**

```ts
khovanovHomology(diagram: PlanarDiagram, coefficients?: 'Z' | 'Q'): KhovanovGroup[]
```

<!-- END GENERATED -->

Find the nonzero bigraded groups of unreduced even Khovanov homology.

## Details

The default coefficients are integers. Use Q for rational coefficients. The output is ordered by homological degree i and then quantum degree j. The limits are eight crossings, eight isolated circles, 4,096 enhanced states and rank 128 per bidegree.

## Examples

### Basic Examples

```ts
const groups = khovanovHomology(torusLink(2, 3));
groups.find((g) => g.j === 7).torsion; // => [2n]
```

### Properties and Relations

The torsion-only summand of the right-handed trefoil vanishes over the rationals.

```ts
const knot = torusLink(2, 3);
khovanovHomology(knot, 'Q').map((g) => g.j); // => [1,3,5,9]
```

## See Also

[`jonesPolynomial`](jonesPolynomial.md) · [`primeKnot`](../p-w/primeKnot.md)
