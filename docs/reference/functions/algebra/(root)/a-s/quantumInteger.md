# quantumInteger

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://www.npmjs.com/package/@danielsimonjr/mathts-algebra)

**Source:** [`algebra/src/laurent.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/laurent.ts)

**Surfaces:** package root

**Usage**

```ts
quantumInteger(n: number): LaurentPolynomial
```

**See Also:** [`addLaurent`](addLaurent.md) · [`divideLaurentExact`](divideLaurentExact.md) · [`evaluateLaurent`](evaluateLaurent.md) · [`formatLaurent`](formatLaurent.md) · [`laurent`](laurent.md) · [`multiplyLaurent`](multiplyLaurent.md) · [`quantumBinomial`](quantumBinomial.md) · [`quantumFactorial`](quantumFactorial.md)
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
