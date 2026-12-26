# formatLaurent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/laurent.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/laurent.ts)

**Surfaces:** package root

**Usage**

```ts
formatLaurent(a: LaurentPolynomial): string
```

**See Also:** [`addLaurent`](addLaurent.md) · [`divideLaurentExact`](divideLaurentExact.md) · [`evaluateLaurent`](evaluateLaurent.md) · [`laurent`](laurent.md) · [`multiplyLaurent`](multiplyLaurent.md) · [`quantumBinomial`](../q-t/quantumBinomial.md) · [`quantumFactorial`](../q-t/quantumFactorial.md) · [`quantumInteger`](../q-t/quantumInteger.md)
<!-- END GENERATED -->

Print a Laurent polynomial in descending lexicographic order.

## Details

Products use explicit multiplication signs. Unit coefficients disappear on nonconstant terms.

## Examples

### Basic Examples

```ts
formatLaurent(quantumInteger(2)); // => 'q + q^-1'
formatLaurent(quantumInteger(0)); // => '0'
```
