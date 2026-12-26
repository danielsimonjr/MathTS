# quantumBinomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://www.npmjs.com/package/@danielsimonjr/mathts-algebra)

**Source:** [`algebra/src/laurent.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/laurent.ts)

**Surfaces:** package root

**Usage**

```ts
quantumBinomial(n: number, k: number): LaurentPolynomial
```

**See Also:** [`addLaurent`](addLaurent.md) · [`divideLaurentExact`](divideLaurentExact.md) · [`evaluateLaurent`](evaluateLaurent.md) · [`formatLaurent`](formatLaurent.md) · [`laurent`](laurent.md) · [`multiplyLaurent`](multiplyLaurent.md) · [`quantumFactorial`](quantumFactorial.md) · [`quantumInteger`](quantumInteger.md)
<!-- END GENERATED -->

Compute the symmetric quantum binomial coefficient.

## Details

Both indices must be integers from 0 through 32. The result is zero when k exceeds n. Otherwise exact division of quantum factorials gives integer coefficients.

## Examples

### Basic Examples

```ts
formatLaurent(quantumBinomial(3, 1)); // => 'q^2 + 1 + q^-2'
evaluateLaurent(quantumBinomial(4, 2), [1n]).toFraction(); // => '6'
```
