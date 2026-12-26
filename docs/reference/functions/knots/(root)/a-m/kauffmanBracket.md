# kauffmanBracket

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/polynomials.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/polynomials.ts)

**Surfaces:** package root

**Usage**

```ts
kauffmanBracket(diagram: PlanarDiagram, method?: BracketMethod): LaurentPolynomial
```

**See Also:** [`jonesPolynomial`](jonesPolynomial.md)
<!-- END GENERATED -->

Compute the exact Kauffman bracket as a Laurent polynomial in A.

## Details

The unknot has value one. Each additional circle contributes −A² − A⁻². The default tangle method combines states with the same remaining connections, degree and loop count. The direct state sum enumerates all smoothings through 16 crossings.

## Examples

### Basic Examples

```ts
const bracket = kauffmanBracket({ crossings: [], circles: 2 });
bracket.terms.map((t) => [t[0][0], t[1].numerator]); // => [[2, -1n], [-2, -1n]]
```

### Properties and Relations

A positive kink multiplies the bracket by −A³.

```ts
const kink = kauffmanBracket({ crossings: [[-1, -2, 2, 1]] }, 'state-sum');
kink.terms.map((t) => [t[0][0], t[1].numerator]); // => [[3, -1n]]
```
