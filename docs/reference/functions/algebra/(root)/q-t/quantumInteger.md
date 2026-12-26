# quantumInteger

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/laurent.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/laurent.ts)

**Surfaces:** package root

**Usage**

```ts
quantumInteger(n: number): LaurentPolynomial
```

**See Also:** [`addLaurent`](../a-p/addLaurent.md) · [`divideLaurentExact`](../a-p/divideLaurentExact.md) · [`evaluateLaurent`](../a-p/evaluateLaurent.md) · [`formatLaurent`](../a-p/formatLaurent.md) · [`laurent`](../a-p/laurent.md) · [`multiplyLaurent`](../a-p/multiplyLaurent.md) · [`quantumBinomial`](quantumBinomial.md) · [`quantumFactorial`](quantumFactorial.md)
<!-- END GENERATED -->

Compute the symmetric quantum integer in q.

## Details

For n from 0 through 32, sum powers of q from n − 1 down to 1 − n in steps of two. At q = 1 the value is n.

## Examples

### Basic Examples

```ts
formatLaurent(quantumInteger(3)); // => 'q^2 + 1 + q^-2'
evaluateLaurent(quantumInteger(3), [1n]).toFraction(); // => '3'
```
