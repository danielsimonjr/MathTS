# mannWhitneyTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/mann-whitney.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/mann-whitney.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function mannWhitneyTest(
  sample1: f64[],
  sample2: f64[],
  opts?: MannWhitneyOptions & NoBootstrap
): Promise<MannWhitneyResult>;
function mannWhitneyTest(
  sample1: f64[],
  sample2: f64[],
  opts?: MannWhitneyOptions
): Promise<MannWhitneyResult | MWBootstrapResult>;
```

<!-- END GENERATED -->
