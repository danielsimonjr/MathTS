# kolmogorovSmirnovTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/kolmogorov-smirnov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/kolmogorov-smirnov.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function kolmogorovSmirnovTest(
  sample: f64[],
  cdfFn?: ((x: f64) => f64) | string,
  opts?: NoBootstrap
): Promise<KSTestResult>;
function kolmogorovSmirnovTest(
  sample: f64[],
  cdfFn?: ((x: f64) => f64) | string,
  opts?: BootstrapOptions
): Promise<KSTestResult | KSBootstrapResult>;
```

<!-- END GENERATED -->
