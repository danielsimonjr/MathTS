# QPolyGamma

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/q-analogues.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/q-analogues.ts)

**Surfaces:** functions export

**Usage**

```ts
QPolyGamma(z: number, q: number): number
QPolyGamma(z: QArgument, q: QArgument): number | Complex
QPolyGamma(n: number, z: number, q: number): number
QPolyGamma(n: number, z: QArgument, q: QArgument): number | Complex
QPolyGamma(n: QArgument, z: QArgument, q?: QArgument): number | Complex
```

**See Also:** [`QBinomial`](QBinomial.md) · [`QFactorial`](QFactorial.md) · [`QGamma`](QGamma.md) · [`QHypergeometricPFQ`](QHypergeometricPFQ.md) · [`QPochhammer`](QPochhammer.md)
<!-- END GENERATED -->

q-polygamma function `psi_q(z)`.

## Details

- Wolfram `QPolyGamma`: derivative of `ln Gamma_q`, built from the geometric sums `sum_{j<n} q^j` and their q-differences.

## Examples

### Basic Examples

```ts
QPolyGamma(0, 0.5, 1.5); // => -2.1736544155855206
```

## See Also

[`QGamma`](QGamma.md).
