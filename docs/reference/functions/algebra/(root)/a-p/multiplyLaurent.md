# multiplyLaurent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/laurent.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/laurent.ts)

**Surfaces:** package root

**Usage**

```ts
multiplyLaurent(a: LaurentPolynomial, b: LaurentPolynomial): LaurentPolynomial
```

**See Also:** [`addLaurent`](addLaurent.md) · [`divideLaurentExact`](divideLaurentExact.md) · [`evaluateLaurent`](evaluateLaurent.md) · [`formatLaurent`](formatLaurent.md) · [`laurent`](laurent.md) · [`quantumBinomial`](../q-t/quantumBinomial.md) · [`quantumFactorial`](../q-t/quantumFactorial.md) · [`quantumInteger`](../q-t/quantumInteger.md)
<!-- END GENERATED -->

Multiply two Laurent polynomials.

## Details

Each pair of terms contributes the product of its coefficients and the sum of its exponent vectors. The product accepts up to one million term pairs.

## Examples

### Basic Examples

```ts
const f = quantumInteger(2);
formatLaurent(multiplyLaurent(f, f)); // => 'q^2 + 2 + q^-2'
```
