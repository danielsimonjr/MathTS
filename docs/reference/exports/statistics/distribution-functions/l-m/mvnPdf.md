# mvnPdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/mvn.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/mvn.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
mvnPdf(x: MvnVector | ScientificVector, mean: MvnVector | ScientificVector, cov: NativeMatrixInput<MvnCov>): number
```

**See Also:** [`mvnSample`](mvnSample.md)
<!-- END GENERATED -->

Multivariate-normal density over `(x, mean, cov)`.

## Details

- Handles the 1-D case with scalar `x`, `mean`, and variance `cov`, and the general k-D case with a length-k `x`, length-k `mean`, and k×k symmetric `cov` (`k = 1` reduces to the standard normal density).

## Examples

### Basic Examples

```ts
mvnPdf(
  [0, 0],
  [0, 0],
  [
    [1, 0],
    [0, 1],
  ]
); // => 0.15915494309189535
mvnPdf(0, 0, 1); // => 0.3989422804014327
```

## See Also

[`mvnSample`](mvnSample.md) draws from the same law.
