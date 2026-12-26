# quantumFactorial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/laurent.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/laurent.ts)

**Surfaces:** package root

**Usage**

```ts
quantumFactorial(n: number): LaurentPolynomial
```

**See Also:** [`addLaurent`](../a-p/addLaurent.md) · [`divideLaurentExact`](../a-p/divideLaurentExact.md) · [`evaluateLaurent`](../a-p/evaluateLaurent.md) · [`formatLaurent`](../a-p/formatLaurent.md) · [`laurent`](../a-p/laurent.md) · [`multiplyLaurent`](../a-p/multiplyLaurent.md) · [`quantumBinomial`](quantumBinomial.md) · [`quantumInteger`](quantumInteger.md)
<!-- END GENERATED -->

Multiply the symmetric quantum integers from 1 through n.

## Details

The empty product is one. For an index from 0 through 32, evaluating at q = 1 recovers the ordinary factorial.

## Examples

### Basic Examples

```ts
formatLaurent(quantumFactorial(2)); // => 'q + q^-1'
evaluateLaurent(quantumFactorial(4), [1n]).toFraction(); // => '24'
```
