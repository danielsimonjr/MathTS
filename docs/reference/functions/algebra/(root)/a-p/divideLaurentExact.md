# divideLaurentExact

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/laurent.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/laurent.ts)

**Surfaces:** package root

**Usage**

```ts
divideLaurentExact(a: LaurentPolynomial, b: LaurentPolynomial, ring?: 'Z' | 'Q'): LaurentPolynomial
```

**See Also:** [`addLaurent`](addLaurent.md) · [`evaluateLaurent`](evaluateLaurent.md) · [`formatLaurent`](formatLaurent.md) · [`laurent`](laurent.md) · [`multiplyLaurent`](multiplyLaurent.md) · [`quantumBinomial`](../q-t/quantumBinomial.md) · [`quantumFactorial`](../q-t/quantumFactorial.md) · [`quantumInteger`](../q-t/quantumInteger.md)
<!-- END GENERATED -->

Find a Laurent polynomial quotient with zero remainder.

## Details

The default coefficient field is rational. Select `'Z'` to require integral inputs and quotient. A zero divisor or a nonzero remainder raises a `RangeError`.

## Examples

### Basic Examples

```ts
const f = quantumFactorial(3);
formatLaurent(divideLaurentExact(f, quantumInteger(2), 'Z')); // => 'q^2 + 1 + q^-2'
```
