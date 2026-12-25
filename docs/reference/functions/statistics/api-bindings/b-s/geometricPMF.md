# geometricPMF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/densities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/densities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
geometricPMF(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
geometricPMF(args_0: number, args_1: number): number
geometricPMF(...args: unknown[]): number | Float64Array<ArrayBufferLike>
```

**See Also:** [`bernoulliPMF`](bernoulliPMF.md) · [`betaPDF`](betaPDF.md) · [`binomialPMF`](binomialPMF.md) · [`entropy`](entropy.md) · [`exponentialCDF`](exponentialCDF.md) · [`exponentialPDF`](exponentialPDF.md) · [`gammaPDF`](gammaPDF.md) · [`jsDivergence`](jsDivergence.md)
<!-- END GENERATED -->

Geometric mass of the first success on trial `k` (or of `k` failures).

## Details

- By default `k` counts trials (1-based): `PMF(k; p) = (1-p)^(k-1) p` for `k = 1, 2, ...` and 0 for an integer `k` below 1.
- `{ failures: true }` counts the failures before the first success instead (the Wolfram and MATLAB convention): `PMF(k; p) = (1-p)^k p` for `k = 0, 1, 2, ...`. `p` is in (0, 1].

## Examples

### Basic Examples

```ts
geometricPMF(3, 0.5); // => 0.125
geometricPMF(3, 0.5, { failures: true }); // => 0.0625
```

## See Also

[`geornd`](../../named-distributions/b-h/geornd.md) draws; [`bernoulliPMF`](bernoulliPMF.md) is the single-trial form.
