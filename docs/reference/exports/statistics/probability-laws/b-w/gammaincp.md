# gammaincp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/probability-laws/error-beta-gamma.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/probability-laws/error-beta-gamma.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
gammaincp(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
gammaincp(args_0: number, args_1: number): number
gammaincp(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`beta`](beta.md) · [`betainc`](betainc.md) · [`betaincc`](betaincc.md) · [`digamma`](digamma.md) · [`erfc`](erfc.md) · [`erfi`](erfi.md) · [`gammaUpper`](gammaUpper.md) · [`gammainc`](gammainc.md)
<!-- END GENERATED -->

Upper regularized incomplete gamma function `Q(a, x) = 1 - P(a, x) = Gamma(a, x) / Gamma(a)`.

## Details

- `gammaincp(a, x)` integrates the gamma density from `x` to infinity and divides by `Gamma(a)`.
- The shape parameter `a` is positive; an `Float64Array` in the second position returns an element-wise `Float64Array`.
- `gammainc(a, x) + gammaincp(a, x) = 1`.

## Examples

### Basic Examples

```ts
gammaincp(0.5, 1); // => 0.15729920705028513
gammaincp(2, 5); // => 0.04042768199451279
gammainc(2, 5) + gammaincp(2, 5); // => 1
```

## See Also

[`gammaincc`](gammaincc.md) is the SciPy-spelled same computation; [`gammainc`](gammainc.md) computes the lower tail; [`gammaUpper`](gammaUpper.md) returns the unregularized integral.
