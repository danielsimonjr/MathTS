# coshIntegral

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/exp-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/exp-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
coshIntegral(x: number): number
```

**See Also:** [`expIntegralE1`](../e/expIntegralE1.md) · [`expn`](../e/expn.md) · [`sinhIntegral`](../s-1/sinhIntegral.md)
<!-- END GENERATED -->

Cosh integral `Chi(x) = gamma + ln x + integral_0^x (cosh(t) - 1)/t dt`.

## Details

- `x > 0`; `-Infinity` at 0 (the pole of `ln x`), `NaN` for `x < 0`.

## Examples

### Basic Examples

```ts
coshIntegral(1); // => 0.8378669409802082
```

## See Also

[`sinhIntegral`](../s-1/sinhIntegral.md).
