# addLaurent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/laurent.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/laurent.ts)

**Surfaces:** package root

**Usage**

```ts
addLaurent(a: LaurentPolynomial, b: LaurentPolynomial): LaurentPolynomial
```

**See Also:** [`divideLaurentExact`](divideLaurentExact.md) · [`evaluateLaurent`](evaluateLaurent.md) · [`formatLaurent`](formatLaurent.md) · [`laurent`](laurent.md) · [`multiplyLaurent`](multiplyLaurent.md) · [`quantumBinomial`](../q-t/quantumBinomial.md) · [`quantumFactorial`](../q-t/quantumFactorial.md) · [`quantumInteger`](../q-t/quantumInteger.md)
<!-- END GENERATED -->

Add two Laurent polynomials.

## Details

Variable names and order must agree. The sum groups like powers and removes zeros.

## Examples

### Basic Examples

```ts
const x = laurent(['x'], [[[1], 1n]]);
formatLaurent(addLaurent(x, x)); // => '2*x'
```
