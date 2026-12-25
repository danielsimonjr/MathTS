# matrixSchur

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/eigen/schur.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/eigen/schur.ts)

**Surfaces:** package root

**Usage**

```ts
matrixSchur(A: DecompositionMatrixInput, opts?: 'real' | (SchurOptions & { output?: 'real'; })): SchurResult
matrixSchur(A: DecompositionMatrixInput, opts: 'complex' | (SchurOptions & { output: 'complex'; })): ComplexSchurResult
matrixSchur(A: DecompositionMatrixInput, opts?: SchurOptions | 'real' | 'complex'): SchurResult | ComplexSchurResult
```

<!-- END GENERATED -->
