# QPochhammer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/q-analogues.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/q-analogues.ts)

**Surfaces:** functions export

**Usage**

```ts
QPochhammer(a: number, q?: number, n?: number): number
QPochhammer(a: QArgument, q?: QArgument, n?: QArgument): number | Complex
QPochhammer(a: QArgument, q?: QArgument, n?: QArgument): number | Complex
```

**See Also:** [`QBinomial`](QBinomial.md) · [`QFactorial`](QFactorial.md) · [`QGamma`](QGamma.md) · [`QHypergeometricPFQ`](QHypergeometricPFQ.md) · [`QPolyGamma`](QPolyGamma.md)
<!-- END GENERATED -->

q-Pochhammer symbol `(a; q)_n` and its infinite form.

## Details

- Wolfram `QPochhammer`. The product over `k` runs until `q^k` is small, so the cost is about `1/(1 - |q|)`; a `q` so close to the unit circle that this exceeds 50 million throws.
- Differences `1 - q^x` use `expm1`, keeping the small-`a` behaviour accurate: `(1; q)_Infinity = 0`.

## Examples

### Basic Examples

```ts
QPochhammer(0, 0.5); // => 1
QPochhammer(1, 0.5); // => 0
```

## See Also

[`QFactorial`](QFactorial.md), [`QBinomial`](QBinomial.md).
