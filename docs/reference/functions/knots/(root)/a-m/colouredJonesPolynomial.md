# colouredJonesPolynomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/coloured.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/coloured.ts)

**Surfaces:** package root

**Usage**

```ts
colouredJonesPolynomial(diagram: PlanarDiagram, colour: number): LaurentPolynomial
```

<!-- END GENERATED -->

Compute the reduced, zero-framed coloured Jones polynomial of a knot.

## Details

Colour means representation dimension, from one through four. The algorithm uses the Chebyshev combination of parallel cables and divides by the corresponding unknot value. The variable is T = t^(1/2). The tangle work bounds apply separately to each cable.

## Examples

### Basic Examples

```ts
const trefoil = torusLink(2, 3);
colouredJonesPolynomial(trefoil, 3).terms.length; // => 7
```

### Properties and Relations

At colour two this convention agrees with the ordinary Jones polynomial.

```ts
const knot = torusLink(2, 3);
const j = formatLaurent(jonesPolynomial(knot));
formatLaurent(colouredJonesPolynomial(knot, 2)) === j; // => true
```

## See Also

[`jonesPolynomial`](jonesPolynomial.md) · [`primeKnot`](../p-w/primeKnot.md)
