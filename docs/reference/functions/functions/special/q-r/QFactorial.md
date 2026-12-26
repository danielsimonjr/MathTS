# QFactorial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/q-analogues.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/q-analogues.ts)

**Surfaces:** functions export

**Usage**

```ts
QFactorial(n: number, q: number): number
QFactorial(n: QArgument, q: QArgument): number | Complex
QFactorial(n: QArgument, q: QArgument): number | Complex
```

**See Also:** [`QBinomial`](QBinomial.md) · [`QGamma`](QGamma.md) · [`QHypergeometricPFQ`](QHypergeometricPFQ.md) · [`QPochhammer`](QPochhammer.md) · [`QPolyGamma`](QPolyGamma.md)
<!-- END GENERATED -->

q-factorial `[n]_q! = prod_{k=1..n} (1 - q^k)/(1 - q)`.

## Details

- Wolfram `QFactorial`; a non-integer `n` gives `Gamma_q(n+1)`, and `q = 1` gives the ordinary factorial `n!`.

## Examples

### Basic Examples

```ts
QFactorial(3, 2); // => 21
```

### Properties and Relations

```ts
QFactorial(3, 1); // => 6
```

## See Also

[`QPochhammer`](QPochhammer.md), [`QGamma`](QGamma.md).
