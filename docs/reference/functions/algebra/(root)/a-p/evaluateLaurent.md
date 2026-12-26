# evaluateLaurent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/laurent.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/laurent.ts)

**Surfaces:** package root

**Usage**

```ts
evaluateLaurent(a: LaurentPolynomial, values: readonly (bigint | Fraction)[]): Fraction
```

**See Also:** [`addLaurent`](addLaurent.md) · [`divideLaurentExact`](divideLaurentExact.md) · [`formatLaurent`](formatLaurent.md) · [`laurent`](laurent.md) · [`multiplyLaurent`](multiplyLaurent.md) · [`quantumBinomial`](../q-t/quantumBinomial.md) · [`quantumFactorial`](../q-t/quantumFactorial.md) · [`quantumInteger`](../q-t/quantumInteger.md)
<!-- END GENERATED -->

Substitute exact values in variable order.

## Details

Supply one bigint or Fraction per variable. A variable raised to a negative power requires a nonzero value.

## Examples

### Basic Examples

```ts
const value = evaluateLaurent(quantumInteger(2), [2n]);
value.toFraction(); // => '5/2'
```
