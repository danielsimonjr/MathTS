# gammaincc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/probability-laws/error-beta-gamma.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/probability-laws/error-beta-gamma.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
gammaincc(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
gammaincc(args_0: number, args_1: number): number
gammaincc(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`beta`](beta.md) · [`betainc`](betainc.md) · [`betaincc`](betaincc.md) · [`digamma`](digamma.md) · [`erfc`](erfc.md) · [`erfi`](erfi.md) · [`gammaUpper`](gammaUpper.md) · [`gammainc`](gammainc.md)
<!-- END GENERATED -->

SciPy-spelled regularized upper incomplete gamma function `Q(a, x)`; this is the same computation [`gammaincp`](gammaincp.md) does.

## Details

- `gammaincc(a, x)` is the exact SciPy `gammaincc` convention: `Q(a, x) = Gamma(a, x) / Gamma(a)`, with both arguments regularized.
- The Mathcad- and Wolfram-spelled _unregularized_ integral `Gamma(a, x)` is [`gammaUpper`](gammaUpper.md).
- An `Float64Array` in the second position returns an element-wise `Float64Array`.

## Examples

### Basic Examples

```ts
gammaincc(3, 1); // => 0.9196986029286058
gammaincc(0.5, 1); // => 0.15729920705028513
```

## See Also

[`gammaincp`](gammaincp.md) is the same function under the MATLAB spelling; [`gammainc`](gammainc.md) is the lower tail; [`gammaUpper`](gammaUpper.md) is the unregularized integral.
