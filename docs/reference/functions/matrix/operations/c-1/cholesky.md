# cholesky

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/triangular/cholesky.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/triangular/cholesky.ts)

**Surfaces:** package root

**Usage**

```ts
cholesky(A: DecompositionMatrixInput, options?: 'lower' | { lower?: true; upper?: false; checkFinite?: boolean; }): CholeskyResult
cholesky(A: DecompositionMatrixInput, options: 'upper' | { upper: true; lower?: false; checkFinite?: boolean; } | { lower: false; upper?: true; checkFinite?: boolean; }): CholeskyUpperResult
cholesky(A: DecompositionMatrixInput, options?: CholeskyModeOption): CholeskyResult | CholeskyUpperResult
```

<!-- END GENERATED -->
