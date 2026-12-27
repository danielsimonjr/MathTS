# hyp1f1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/hypergeometric.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/hypergeometric.ts)

**Surfaces:** functions export

**Usage**

```ts
hyp1f1(a: number, b: number, z: number): number
hyp1f1(a: ScalarOrComplex, b: ScalarOrComplex, z: ScalarOrComplex): Complex
hyp1f1(a: ScalarOrComplex, b: ScalarOrComplex, z: ScalarOrComplex): ScalarOrComplex
```

**See Also:** [`hyp0f1`](hyp0f1.md) · [`hyp2f1`](hyp2f1.md) · [`pFq`](../p/pFq.md)
<!-- END GENERATED -->

Kummer's confluent hypergeometric function `1F1(a; b; z)`.

## Details

- Real or complex `a, b, z`. Terminating polynomials for a nonpositive integer `a`; stable recurrences and continuation elsewhere.

## Examples

### Basic Examples

```ts
hyp1f1(1, 2, 0.5); // => 1.2974425414002562
```

## See Also

[`hyp0f1`](hyp0f1.md), [`hyp2f1`](hyp2f1.md).
