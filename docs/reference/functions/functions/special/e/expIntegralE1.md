# expIntegralE1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/exp-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/exp-integrals.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
expIntegralE1(x: number): number
```

**See Also:** [`coshIntegral`](../c/coshIntegral.md) · [`expn`](expn.md) · [`sinhIntegral`](../s-1/sinhIntegral.md)
<!-- END GENERATED -->

Exponential integral `E1(x) = -Ei(-x)` for `x > 0`.

## Details

- `Infinity` at 0, `NaN` for `x < 0`. Continued-fraction and series regions switch inside, so both tails are accurate.

## Examples

### Basic Examples

```ts
expIntegralE1(1); // => 0.2193839343955205
```

## See Also

[`expn`](expn.md).
