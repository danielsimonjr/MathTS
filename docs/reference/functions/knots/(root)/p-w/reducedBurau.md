# reducedBurau

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/braids.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/braids.ts)

**Surfaces:** package root

**Usage**

```ts
reducedBurau(strands: number, word: readonly number[]): LaurentPolynomial[][]
```

**See Also:** [`braidEqual`](../a-m/braidEqual.md) · [`garsideNormalForm`](../a-m/garsideNormalForm.md)
<!-- END GENERATED -->

Compute the reduced Burau matrix of a braid over the Laurent ring in t.

## Details

Take the quotient of the unreduced action by the constant vector, using the first n−1 coordinate classes as a basis. Up to 16 strands and 128 letters are supported. Equal matrices cannot decide braid equality in general because the representation is unfaithful on five or more strands.

## Examples

### Basic Examples

```ts
const entry = reducedBurau(2, [1])[0][0];
entry.terms.map((t) => [t[0][0], t[1].numerator]); // => [[1, -1n]]
```

### Properties and Relations

On three strands a full positive twist acts by the scalar t cubed.

```ts
const full = reducedBurau(3, [1, 2, 1, 2, 1, 2]);
full[0][0].terms[0][0]; // => [3]
full[0][1].terms; // => []
```
