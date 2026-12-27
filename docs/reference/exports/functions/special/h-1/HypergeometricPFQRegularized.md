# HypergeometricPFQRegularized

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/heun-lame/pfq-regularized.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/heun-lame/pfq-regularized.ts)

**Surfaces:** functions export

**Usage**

```ts
HypergeometricPFQRegularized(a: readonly ScalarOrComplex[], b: readonly ScalarOrComplex[], z: ScalarOrComplex): number | Complex
```

<!-- END GENERATED -->

Regularized generalized hypergeometric function `pFq(a; b; z) / (Gamma(b1) ... Gamma(bs))`.

## Details

- Wolfram `HypergeometricPFQRegularized`: the generalized hypergeometric series divided by the product of the gamma functions of the lower parameters, so it stays finite when a lower parameter is a nonpositive integer.

## Examples

### Basic Examples

```ts
HypergeometricPFQRegularized([1, 1], [2], 0.25); // => 1.1507282898071234
```

## See Also

[`QHypergeometricPFQ`](../q-r/QHypergeometricPFQ.md).
