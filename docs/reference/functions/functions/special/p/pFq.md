# pFq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/hypergeometric.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/hypergeometric.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
pFq(a: ScientificVector, b: ScientificVector, z: number): number | Complex
pFq(a: ParamVector, b: ParamVector, z: ScalarOrComplex): number | Complex
```

**See Also:** [`hyp0f1`](../h-2/hyp0f1.md) · [`hyp1f1`](../h-2/hyp1f1.md) · [`hyp2f1`](../h-2/hyp2f1.md)
<!-- END GENERATED -->

Generalized hypergeometric function `pFq(a; b; z)`.

## Details

- The terminating and non-terminating series over any number of upper and lower parameters; this is the shared engine behind `hyp0f1`, `hyp1f1` and the regularized form.

## Examples

### Basic Examples

```ts
pFq([1, 1], [2], 0.25); // => 1.1507282898071234
```

## See Also

[`HypergeometricPFQRegularized`](../h-1/HypergeometricPFQRegularized.md).
