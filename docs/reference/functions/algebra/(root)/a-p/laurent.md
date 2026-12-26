# laurent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/laurent.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/laurent.ts)

**Surfaces:** package root

**Usage**

```ts
laurent(variables: readonly string[], terms: Iterable<LaurentTerm>): LaurentPolynomial
```

**See Also:** [`addLaurent`](addLaurent.md) · [`divideLaurentExact`](divideLaurentExact.md) · [`evaluateLaurent`](evaluateLaurent.md) · [`formatLaurent`](formatLaurent.md) · [`multiplyLaurent`](multiplyLaurent.md) · [`quantumBinomial`](../q-t/quantumBinomial.md) · [`quantumFactorial`](../q-t/quantumFactorial.md) · [`quantumInteger`](../q-t/quantumInteger.md)
<!-- END GENERATED -->

Construct a Laurent polynomial from exponent vectors and exact coefficients.

## Details

The exponent vectors follow the variable order. Terms with the same vector combine, and a zero coefficient removes the term.

## Examples

### Basic Examples

```ts
const f = laurent(
  ['x'],
  [
    [[1], 2n],
    [[1], -1n],
    [[-1], 3n],
  ]
);
formatLaurent(f); // => 'x + 3*x^-1'
```
