# eigh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/eigh-svd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/eigh-svd.ts)

**Surfaces:** functions export

**Usage**

```ts
eigh(A: LinalgMatrixInput, options: EighOptions & ({ eigvalsOnly: true; } | { eigvals_only: true; })): number[]
eigh(A: LinalgMatrixInput, options?: EighOptions & { eigvalsOnly?: false; eigvals_only?: false; }): EighResult
eigh(A: LinalgMatrixInput, options?: EighOptions): EighResult | number[]
```

**See Also:** [`condeig`](../c-1/condeig.md) · [`eigsK`](eigsK.md) · [`eigvalsh`](eigvalsh.md) · [`gsvd`](../g-i/gsvd.md) · [`svdappend`](../s-2/svdappend.md) · [`svdsketch`](../s-2/svdsketch.md) · [`svdvals`](../s-3/svdvals.md)
<!-- END GENERATED -->
