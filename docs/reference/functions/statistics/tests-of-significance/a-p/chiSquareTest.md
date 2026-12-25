# chiSquareTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/chi-square.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/chi-square.ts)

**Surfaces:** functions export

**Usage**

```ts
function chiSquareTest(
  observed: NativeMatrixInput<f64[] | f64[][]>,
  expected?: f64[] | VectorMatrix,
  opts?: NoBootstrap
): Promise<ChiSquareResult>;
function chiSquareTest(
  observed: NativeMatrixInput<f64[] | f64[][]>,
  expected?: f64[] | VectorMatrix,
  opts?: BootstrapOptions
): Promise<ChiSquareResult | ChiSquareBootstrapResult>;
```

<!-- END GENERATED -->
