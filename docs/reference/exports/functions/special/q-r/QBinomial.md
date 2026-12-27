# QBinomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/q-analogues.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/q-analogues.ts)

**Surfaces:** functions export

**Usage**

```ts
QBinomial(n: number, m: number, q: number): number
QBinomial(n: QArgument, m: QArgument, q: QArgument): number | Complex
QBinomial(n: QArgument, m: QArgument, q: QArgument): number | Complex
```

**See Also:** [`QFactorial`](QFactorial.md) · [`QGamma`](QGamma.md) · [`QHypergeometricPFQ`](QHypergeometricPFQ.md) · [`QPochhammer`](QPochhammer.md) · [`QPolyGamma`](QPolyGamma.md)
<!-- END GENERATED -->

Gaussian binomial coefficient `binom(n, m)_q`.

## Details

- Wolfram `QBinomial`. Near a root of unity, where the product form cancels, the value comes from the q-Pascal recurrence instead.

## Examples

### Basic Examples

```ts
QBinomial(4, 2, 0.5); // => 2.1875
```

## See Also

[`QFactorial`](QFactorial.md).
