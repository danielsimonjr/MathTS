# betaincc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/probability-laws/error-beta-gamma.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/probability-laws/error-beta-gamma.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
betaincc(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>, args_2: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
betaincc(args_0: number, args_1: number, args_2: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
betaincc(args_0: number, args_1: number, args_2: number): number
betaincc(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`beta`](beta.md) · [`betainc`](betainc.md) · [`digamma`](digamma.md) · [`erfc`](erfc.md) · [`erfi`](erfi.md) · [`gammaUpper`](gammaUpper.md) · [`gammainc`](gammainc.md) · [`gammaincc`](gammaincc.md)
<!-- END GENERATED -->

Complementary regularized incomplete beta function `1 - I_x(a, b) = I_(1-x)(b, a)`.

## Details

- The symmetry identity is evaluated directly, so the value keeps its significant digits where `betainc(a, b, x, 'upper')` would subtract two nearly equal numbers near `x = 1`.
- The parameters are positive shape parameters, and the limit `x` lies in `[0, 1]`.
- All three arguments may be `Float64Array`s of one common length, which returns an element-wise `Float64Array`; a length mismatch throws a `RangeError`.

## Examples

### Basic Examples

```ts
betaincc(2, 3, 0.3); // => 0.6517
betaincc(2, 3, 1); // => 0
betainc(2, 3, 0.3) + betaincc(2, 3, 0.3); // => 1
```

## See Also

[`betainc`](betainc.md) computes the lower tail and takes the same complement as its `'upper'` mode; [`beta`](beta.md) is the unnormalized beta function.
