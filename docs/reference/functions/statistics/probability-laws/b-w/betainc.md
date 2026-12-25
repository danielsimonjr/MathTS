# betainc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/probability-laws/error-beta-gamma.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/probability-laws/error-beta-gamma.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
betainc(args_0: number, args_1: number, args_2: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
betainc(args_0: number, args_1: number, args_2: Float64Array<ArrayBufferLike>, args_3: string): Float64Array<ArrayBufferLike>
betainc(args_0: number, args_1: number, args_2: number): number
betainc(args_0: number, args_1: number, args_2: number, args_3: string): number
betainc(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`beta`](beta.md) · [`betaincc`](betaincc.md) · [`digamma`](digamma.md) · [`erfc`](erfc.md) · [`erfi`](erfi.md) · [`gammaUpper`](gammaUpper.md) · [`gammainc`](gammainc.md) · [`gammaincc`](gammaincc.md)
<!-- END GENERATED -->

Regularized incomplete beta function `I_x(a, b)`, with an optional tail mode.

## Details

- `betainc(a, b, x)` integrates the beta density to `x` and divides by `B(a, b)`, so the result lies in `[0, 1]`; `a` and `b` are positive shape parameters.
- The optional fourth argument is the tail mode: `'lower'` (default) gives `I_x(a, b)`, `'upper'` gives the complement `1 - I_x(a, b) = I_(1-x)(b, a)`.
- An unknown tail string throws a `RangeError` naming the expected modes.
- An `Float64Array` in the third position returns an element-wise `Float64Array`.

## Options

- `'lower'` - integrate from 0 to x (default).
- `'upper'` - integrate from x to 1, computed from the symmetric form.

## Examples

### Basic Examples

```ts
betainc(2, 3, 0.3); // => 0.3483
betainc(2, 3, 0.3, 'upper'); // => 0.6517
betainc(2, 3, 1); // => 1
```

### Array Limits

```ts
Array.from(betainc(2, 3, new Float64Array([0.3, 0.5]))); // => [0.3483, 0.6875]
```

## See Also

[`betaincc`](betaincc.md) computes the complement directly; [`beta`](beta.md) is the unnormalized beta function; [`gammainc`](gammainc.md) is the gamma counterpart.
