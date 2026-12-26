# jonesPolynomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/polynomials.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/polynomials.ts)

**Surfaces:** package root

**Usage**

```ts
jonesPolynomial(diagram: PlanarDiagram, method?: BracketMethod): LaurentPolynomial
```

**See Also:** [`kauffmanBracket`](kauffmanBracket.md)
<!-- END GENERATED -->

Compute the Jones polynomial in T, the square root of t.

## Details

Multiply the bracket by (−A³) raised to minus the writhe, then set T = A⁻². The result has exact integer coefficients. Equal values alone cannot establish that two knots are equivalent.

## Examples

### Basic Examples

```ts
const p = jonesPolynomial({
  crossings: [
    [-5, -6, 4, 3],
    [-3, -4, 6, 5],
  ],
});
p.variables; // => ['T']
p.terms.map((t) => [t[0][0], t[1].numerator]); // => [[5, -1n], [1, -1n]]
```

### Properties and Relations

Writhe normalization cancels the factor from a kink.

```ts
const p = jonesPolynomial({ crossings: [[-1, -2, 2, 1]] });
p.terms.map((t) => [t[0][0], t[1].numerator]); // => [[0, 1n]]
```

### Neat Examples

Mirroring replaces each power of T by its reciprocal. Use [`mirrorDiagram`](mirrorDiagram.md)
on the trefoil and [`formatLaurent`](../../../algebra/%28root%29/a-p/formatLaurent.md) to inspect the exponents in both polynomials.

```ts
const knot = torusLink(2, 3);
formatLaurent(jonesPolynomial(knot)); // => '-T^8 + T^6 + T^2'
formatLaurent(jonesPolynomial(mirrorDiagram(knot))); // => 'T^-2 + T^-6 - T^-8'
```
