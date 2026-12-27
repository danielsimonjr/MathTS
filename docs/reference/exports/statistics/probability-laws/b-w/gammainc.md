# gammainc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/probability-laws/error-beta-gamma.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/probability-laws/error-beta-gamma.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
gammainc(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
gammainc(args_0: number, args_1: Float64Array<ArrayBufferLike>, args_2: string): Float64Array<ArrayBufferLike>
gammainc(args_0: number, args_1: number): number
gammainc(args_0: number, args_1: number, args_2: string): number
gammainc(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`beta`](beta.md) · [`betainc`](betainc.md) · [`betaincc`](betaincc.md) · [`digamma`](digamma.md) · [`erfc`](erfc.md) · [`erfi`](erfi.md) · [`gammaUpper`](gammaUpper.md) · [`gammaincc`](gammaincc.md)
<!-- END GENERATED -->

Regularized incomplete gamma function `P(a, x)`, with MATLAB-compatible tail modes.

## Details

- `gammainc(a, x)` = `Integral_0^x t^(a-1) exp(-t)/dt / Gamma(a)`, the CDF of the gamma shape `a` at `x`; the shape parameter `a` is positive.
- The optional third argument is the tail mode. `'lower'` (default) gives `P(a, x)`; `'upper'` gives `Q(a, x) = 1 - P(a, x)`; `'scaledlower'` and `'scaledupper'` multiply those by `exp(x)`, so `gammainc(1, 1, 'scaledlower') = 1.718...` and `gammainc(1, 1, 'scaledupper') = 1`.
- An unknown tail string throws a `RangeError` naming the expected modes.
- An `Float64Array` in the second position returns an element-wise `Float64Array`.

## Options

- `'lower'` - `P(a, x)` (default).
- `'upper'` - `Q(a, x) = 1 - P(a, x)`.
- `'scaledlower'` - `exp(x) * P(a, x)`.
- `'scaledupper'` - `exp(x) * Q(a, x)`.

## Examples

### Basic Examples

```ts
gammainc(1, 1); // => 0.6321205588285577
gammainc(1, 1, 'upper'); // => 0.36787944117144233
gammainc(1, 1, 'scaledupper'); // => 1
```

### Array Limits

```ts
Array.from(gammainc(1, new Float64Array([1, 2]))); // => [0.6321205588285577, 0.8646647167633873]
```

## See Also

[`gammaincp`](gammaincp.md) computes the upper tail; [`gammaincc`](gammaincc.md) is its SciPy-spelled alias; [`gammaUpper`](gammaUpper.md) returns the unregularized integral.
