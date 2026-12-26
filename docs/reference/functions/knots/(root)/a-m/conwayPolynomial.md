# conwayPolynomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/homfly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/homfly.ts)

**Surfaces:** package root

**Usage**

```ts
conwayPolynomial(strands: number, word: readonly number[]): LaurentPolynomial
```

**See Also:** [`alexanderPolynomial`](alexanderPolynomial.md) · [`homflyPolynomial`](homflyPolynomial.md)
<!-- END GENERATED -->

Compute the Conway polynomial of an oriented braid closure.

## Details

Set a equal to one in the normalized HOMFLY-PT polynomial. The resulting polynomial in z assigns one to the unknot and zero to the unlink with at least two components.

## Examples

### Basic Examples

```ts
const p = conwayPolynomial(2, [1, 1, 1]);
p.terms.map((t) => [t[0][0], t[1].numerator]); // => [[2, 1n], [0, 1n]]
conwayPolynomial(2, []).terms; // => []
```

### Properties and Relations

The coefficient of z for a two-component link gives its linking number.

```ts
conwayPolynomial(2, [-1, -1]).terms[0][1].numerator; // => -1n
```
