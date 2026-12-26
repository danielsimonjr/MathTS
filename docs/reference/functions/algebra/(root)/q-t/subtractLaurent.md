# subtractLaurent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/laurent.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/laurent.ts)

**Surfaces:** package root

**Usage**

```ts
subtractLaurent(a: LaurentPolynomial, b: LaurentPolynomial): LaurentPolynomial
```

**See Also:** [`addLaurent`](../a-p/addLaurent.md) · [`divideLaurentExact`](../a-p/divideLaurentExact.md) · [`evaluateLaurent`](../a-p/evaluateLaurent.md) · [`formatLaurent`](../a-p/formatLaurent.md) · [`laurent`](../a-p/laurent.md) · [`multiplyLaurent`](../a-p/multiplyLaurent.md) · [`quantumBinomial`](quantumBinomial.md) · [`quantumFactorial`](quantumFactorial.md)
<!-- END GENERATED -->

Subtract one Laurent polynomial from another.

## Details

Both inputs must use the same variables in the same order. Subtracting a polynomial from itself leaves the empty term list.

## Examples

### Basic Examples

```ts
const f = quantumInteger(3);
formatLaurent(subtractLaurent(f, f)); // => '0'
```
