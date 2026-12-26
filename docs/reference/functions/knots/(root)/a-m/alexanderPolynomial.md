# alexanderPolynomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/homfly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/homfly.ts)

**Surfaces:** package root

**Usage**

```ts
alexanderPolynomial(strands: number, word: readonly number[]): LaurentPolynomial
```

**See Also:** [`conwayPolynomial`](conwayPolynomial.md) · [`homflyPolynomial`](homflyPolynomial.md)
<!-- END GENERATED -->

Compute the Alexander polynomial from an oriented braid word.

## Details

The Laurent variable T stands for the square root of t. Substitution of T − T⁻¹ into the Conway polynomial fixes the sign and monomial conventions.

## Examples

### Basic Examples

```ts
const p = alexanderPolynomial(2, [1, 1, 1]);
p.terms.map((t) => [t[0][0], t[1].numerator]); // => [[2, 1n], [0, -1n], [-2, 1n]]
```

### Properties and Relations

For a knot, evaluating at one gives one.

```ts
const p = alexanderPolynomial(3, [1, -2, 1, -2]);
p.terms.reduce((s, t) => s + t[1].numerator, 0n); // => 1n
```
