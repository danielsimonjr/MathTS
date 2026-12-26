# sinhIntegral

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/exp-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/exp-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
sinhIntegral(x: number): number
```

**See Also:** [`coshIntegral`](../c/coshIntegral.md) · [`expIntegralE1`](../e/expIntegralE1.md) · [`expn`](../e/expn.md)
<!-- END GENERATED -->

Sinh integral `Shi(x) = integral_0^x sinh(t)/t dt`.

## Details

- Odd in `x`; the whole real line is covered by the even power series.

## Examples

### Basic Examples

```ts
sinhIntegral(1); // => 1.0572508753757286
```

## See Also

[`coshIntegral`](../c/coshIntegral.md).
