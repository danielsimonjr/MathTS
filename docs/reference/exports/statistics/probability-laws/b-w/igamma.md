# igamma

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/probability-laws/error-beta-gamma.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/probability-laws/error-beta-gamma.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
igamma(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
igamma(args_0: number, args_1: number): number
igamma(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`beta`](beta.md) · [`betainc`](betainc.md) · [`betaincc`](betaincc.md) · [`digamma`](digamma.md) · [`erfc`](erfc.md) · [`erfi`](erfi.md) · [`gammaUpper`](gammaUpper.md) · [`gammainc`](gammainc.md)
<!-- END GENERATED -->

MATLAB-spelled unregularized upper incomplete gamma function `Gamma(a, x)`; this computes the same integral [`gammaUpper`](gammaUpper.md) does.

## Details

- `igamma(a, x)` is the Mathcad `Gamma(a, x)` / Mathematica `Gamma[a, x]`, not the MATLAB regularized quotient: the regularized form is [`gammaincp`](gammaincp.md).
- All real orders `a` are supported, including `a <= 0` for `x > 0`.
- An `Float64Array` in the second position returns an element-wise `Float64Array`.

## Examples

### Basic Examples

```ts
igamma(0.5, 1); // => 0.278805585281
igamma(2, 5); // => 0.04042768199451279
```

## See Also

[`gammaUpper`](gammaUpper.md) is the same computation with the descriptive name; [`gammaincp`](gammaincp.md) returns the regularized quotient.
