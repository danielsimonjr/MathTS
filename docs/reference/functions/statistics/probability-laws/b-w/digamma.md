# digamma

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/probability-laws/error-beta-gamma.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/probability-laws/error-beta-gamma.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
digamma(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
digamma(args_0: number): number
digamma(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`beta`](beta.md) · [`betainc`](betainc.md) · [`betaincc`](betaincc.md) · [`erfc`](erfc.md) · [`erfi`](erfi.md) · [`gammaUpper`](gammaUpper.md) · [`gammainc`](gammainc.md) · [`gammaincc`](gammaincc.md)
<!-- END GENERATED -->

Digamma function `psi(x) = d/dx ln Gamma(x)`.

## Details

- `digamma(x)` evaluates the derivative of the log gamma; a Float64Array maps element-wise.

## Examples

### Basic Examples

```ts
digamma(1); // => -0.5772156649015342
```

## See Also

[`lgamma`](lgamma.md) is the function it differentiates.
