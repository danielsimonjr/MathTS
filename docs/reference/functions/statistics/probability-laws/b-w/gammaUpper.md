# gammaUpper

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/probability-laws/error-beta-gamma.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/probability-laws/error-beta-gamma.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
gammaUpper(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
gammaUpper(args_0: number, args_1: number): number
gammaUpper(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`beta`](beta.md) · [`betainc`](betainc.md) · [`betaincc`](betaincc.md) · [`digamma`](digamma.md) · [`erfc`](erfc.md) · [`erfi`](erfi.md) · [`gammainc`](gammainc.md) · [`gammaincc`](gammaincc.md)
<!-- END GENERATED -->

Unregularized upper incomplete gamma function `Gamma(a, x) = Integral_x^inf t^(a-1) exp(-t)/dt`.

## Details

- This is the Mathcad `Gamma(a, x)` and the Mathematica `Gamma[a, x]`; the regularized quotient `Gamma(a, x) / Gamma(a)` is [`gammaincp`](gammaincp.md).
- All real orders `a` are supported, including `a <= 0` for `x > 0`, where the regularized form would divide by a pole.
- `x` is a non-negative lower limit, or an `Float64Array` of limits, which returns an element-wise `Float64Array`.
- `gammaUpper(a, x) = Gamma(a) * gammaincp(a, x)` for positive `a`.

## Examples

### Basic Examples

```ts
gammaUpper(0.5, 1); // => 0.278805585281
gammaUpper(2, 5); // => 0.04042768199451279
```

### Relation to the Regularized Form

```ts
gammaUpper(2, 5) / gammaincp(2, 5); // => 1
```

## See Also

[`igamma`](igamma.md) is the MATLAB-spelled same computation; [`gammaincp`](gammaincp.md) and [`gammaincc`](gammaincc.md) divide by `Gamma(a)`.
