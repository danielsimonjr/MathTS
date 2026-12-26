# homflyPolynomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/homfly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/homfly.ts)

**Surfaces:** package root

**Usage**

```ts
homflyPolynomial(strands: number, word: readonly number[]): LaurentPolynomial
```

**See Also:** [`alexanderPolynomial`](alexanderPolynomial.md) · [`conwayPolynomial`](conwayPolynomial.md)
<!-- END GENERATED -->

Compute the HOMFLY-PT polynomial of a braid closure.

## Details

The convention is aP₊ − a⁻¹P₋ = zP₀ with unknot value one. The implementation normalizes the Ocneanu trace of a Hecke word. The input permits up to six strands and 128 letters within the trace budget.

## Examples

### Basic Examples

```ts
const p = homflyPolynomial(2, [1, 1, 1]);
p.variables; // => ['a', 'z']
p.terms.map((t) => [t[0], t[1].numerator]); // => [[[ -2, 2 ], 1n], [[ -2, 0 ], 2n], [[ -4, 0 ], -1n]]
```

### Properties and Relations

A single negative stabilization of the one-strand braid still gives the unknot.

```ts
const p = homflyPolynomial(2, [-1]);
p.terms.map((t) => [t[0], t[1].numerator]); // => [[[0, 0], 1n]]
```
