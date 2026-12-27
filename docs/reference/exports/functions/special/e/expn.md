# expn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/exp-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/exp-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
expn(n: number, x: number): number
```

**See Also:** [`coshIntegral`](../c/coshIntegral.md) · [`expIntegralE1`](expIntegralE1.md) · [`sinhIntegral`](../s-1/sinhIntegral.md)
<!-- END GENERATED -->

Generalised exponential integral `E_n(x) = integral_1^Infinity exp(-x t)/t^n dt`.

## Details

- `n >= 1` and `x > 1` run the modified Lentz continued fraction; smaller `x` shifts by the recurrence `n E_{n+1}(x) + x E_n(x) = exp(-x)`. The order is capped.

## Examples

### Basic Examples

```ts
expn(2, 1); // => 0.14849550677592183
```

## See Also

[`expIntegralE1`](expIntegralE1.md).
