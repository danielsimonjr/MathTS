# schurPolynomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/tableaux.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/tableaux.ts)

**Surfaces:** package root

**Usage**

```ts
schurPolynomial(shape: readonly number[], variables: readonly string[]): LaurentPolynomial
```

**See Also:** [`hookLengths`](../a-p/hookLengths.md) · [`inverseRsk`](../a-p/inverseRsk.md) · [`kostkaNumber`](../a-p/kostkaNumber.md) · [`littlewoodRichardson`](../a-p/littlewoodRichardson.md) · [`rsk`](rsk.md) · [`semistandardTableaux`](semistandardTableaux.md) · [`standardTableauCount`](standardTableauCount.md) · [`standardTableaux`](standardTableaux.md)
<!-- END GENERATED -->

Expand a Schur polynomial in a specified list of variables.

## Details

Each semistandard tableau contributes one monomial. The exponent of each variable counts the occurrences of its letter. The result is a Laurent polynomial with nonnegative exponents. Supply 1 through 32 distinct variable names and at most 32 cells. The search stops above 100,000 states.

## Examples

### Basic Examples

```ts
const s = schurPolynomial([2, 1], ['x', 'y']);
formatLaurent(s); // => 'x^2*y + x*y^2'
```

### Properties and Relations

Setting every variable to one counts the tableaux in that alphabet.

```ts
const s = schurPolynomial([2, 1], ['x', 'y']);
evaluateLaurent(s, [1n, 1n]).toFraction(); // => '2'
semistandardTableaux([2, 1], 2).length; // => 2
```

### Applications

For the partition (2, 1, 0), subtract adjacent parts to obtain the A₂
highest weight (1, 1). Compare the Schur polynomial at the identity with the
dimension from [`weylDimension`](../../../lie/%28root%29/a-w/weylDimension.md).

```ts
const { weylDimension } = await import('@danielsimonjr/mathts-lie');
const character = schurPolynomial([2, 1], ['x', 'y', 'z']);
evaluateLaurent(character, [1n, 1n, 1n]).toFraction(); // => '8'
weylDimension('A2', [1, 1]); // => 8n
```
