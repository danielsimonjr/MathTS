# QGamma

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/q-analogues.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/q-analogues.ts)

**Surfaces:** functions export

**Usage**

```ts
QGamma(z: number, q: number): number
QGamma(z: QArgument, q: QArgument): number | Complex
QGamma(z: QArgument, q: QArgument): number | Complex
```

**See Also:** [`QBinomial`](QBinomial.md) · [`QFactorial`](QFactorial.md) · [`QHypergeometricPFQ`](QHypergeometricPFQ.md) · [`QPochhammer`](QPochhammer.md) · [`QPolyGamma`](QPolyGamma.md)
<!-- END GENERATED -->

q-gamma function `Gamma_q(z)`.

## Details

- Wolfram `QGamma`, for `0 < |q| < 1`: the product `prod_k (1 - q^(k+1)) / (1 - q^(k+z)) (1-q)^(1-z)`. `QFactorial` of a non-integer goes through this continuation.

## Examples

### Basic Examples

```ts
QGamma(2, 0.5); // => 1
```

## See Also

[`QFactorial`](QFactorial.md).
