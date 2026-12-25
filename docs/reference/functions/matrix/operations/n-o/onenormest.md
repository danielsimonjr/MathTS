# onenormest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/matrix-action-and-eigen.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/matrix-action-and-eigen.ts)

**Surfaces:** functions export

**Usage**

```ts
onenormest(A: LinearOperatorLike, opts?: { t?: number; itmax?: number; computeVectors?: false; }): number
onenormest(A: LinearOperatorLike, opts: { t?: number; itmax?: number; computeVectors: true; }): OneNormEstResult
onenormest(A: LinearOperatorLike, opts?: OneNormEstOptions): number | OneNormEstResult
```

**See Also:** [`eigsSparse`](../e/eigsSparse.md) · [`expmMultiply`](../e/expmMultiply.md) · [`funmMultiplyKrylov`](../f-h/funmMultiplyKrylov.md) · [`lobpcg`](../l/lobpcg.md)
<!-- END GENERATED -->
