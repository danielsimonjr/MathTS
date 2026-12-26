# expit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/special/everyday.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/special/everyday.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
expit(args_0: number): number
expit(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
expit(...args: unknown[]): unknown
```

**See Also:** [`ChebyshevU`](../c-1/ChebyshevU.md) · [`DAi`](../d-1/DAi.md) · [`DBi`](../d-1/DBi.md) · [`InverseEllipticNomeQ`](../i-1/InverseEllipticNomeQ.md) · [`Ucheb`](../u-v/Ucheb.md) · [`betaln`](../b-1/betaln.md) · [`binom`](../b-1/binom.md) · [`ellipticCE`](../e-1/ellipticCE.md)
<!-- END GENERATED -->

Convert log odds to a probability with the logistic sigmoid.

## Details

- `x` — Scalar number, `Float64Array`, nested array, or matrix; arrays map element-wise.

## Examples

### Basic Examples

```ts
expit(2); // => 0.8807970779778823
```

### Properties and Relations

For a probability in the open unit interval, the sigmoid reverses the logit transform.

```ts
expit(logit(0.8)); // => 0.8
```

## See Also

[`logit`](../l-4/logit.md) is the inverse.
