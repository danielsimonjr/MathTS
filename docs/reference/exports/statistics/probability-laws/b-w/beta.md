# beta

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/probability-laws/error-beta-gamma.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/probability-laws/error-beta-gamma.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
beta(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
beta(args_0: number, args_1: number): number
beta(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`betainc`](betainc.md) · [`betaincc`](betaincc.md) · [`digamma`](digamma.md) · [`erfc`](erfc.md) · [`erfi`](erfi.md) · [`gammaUpper`](gammaUpper.md) · [`gammainc`](gammainc.md) · [`gammaincc`](gammaincc.md)
<!-- END GENERATED -->

Beta function `B(a, b) = Gamma(a) Gamma(b) / Gamma(a + b)`.

## Details

- `beta(a, b)` takes two positive parameters; a Float64Array of first parameters maps element-wise.

## Examples

### Basic Examples

```ts
beta(2, 3); // => 0.08333333333333355
```

## See Also

[`betaPDF`](../../api-bindings/b-s/betaPDF.md) normalizes with it; [`gamma`](../../api-bindings/b-s/gamma.md) is its factor form.
