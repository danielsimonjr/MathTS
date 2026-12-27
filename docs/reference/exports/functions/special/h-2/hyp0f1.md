# hyp0f1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/hypergeometric.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/hypergeometric.ts)

**Surfaces:** functions export

**Usage**

```ts
hyp0f1(b: number, z: number): number
hyp0f1(b: ScalarOrComplex, z: ScalarOrComplex): Complex
hyp0f1(b: ScalarOrComplex, z: ScalarOrComplex): ScalarOrComplex
```

**See Also:** [`hyp1f1`](hyp1f1.md) · [`hyp2f1`](hyp2f1.md) · [`pFq`](../p/pFq.md)
<!-- END GENERATED -->

Confluent hypergeometric limit function `0F1(; b; z)`.

## Details

- Ascending Pochhammer series for `|z| <= 25`, Bessel `I_{b-1}`/`J_{b-1}` beyond, for real or complex `b, z`.

## Examples

### Basic Examples

```ts
hyp0f1(1, 0.5); // => 1.5660829297563503
```

## See Also

[`hyp1f1`](hyp1f1.md), [`hyp2f1`](hyp2f1.md).
