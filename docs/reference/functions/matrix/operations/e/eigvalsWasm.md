# eigvalsWasm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/eigen/eig-wasm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/eigen/eig-wasm.ts)

**Surfaces:** package root

**Usage**

```ts
function eigvalsWasm(
  matrix: DecompositionMatrixInput,
  options?: Omit<EigOptions, 'computeVectors'>
): Promise<Array<{ re: number; im: number }>>;
```

**See Also:** [`eigWasm`](eigWasm.md) · [`spectralRadiusWasm`](../s-2/spectralRadiusWasm.md)
<!-- END GENERATED -->

Eigenvalues-only eigendecomposition (async wrapper over the JS kernel).

## Details

- Returns `Promise<Array<{ re, im }>>`; the WASM eig path was retired after it measured 0.2–0.7× of the JS path, so the wrapper delegates to the synchronous `eigvals` kernel and keeps its Promise shape for existing callers.
- The usage line is written as a declaration because the function is Promise-returning; an example must be awaited by the caller.

## Examples

### Basic Examples

```ts
const values = await eigvalsWasm(
  parallelMatrix([
    [2, 0],
    [0, 3],
  ])
);
values.map((v) => v.re).sort(); // => [2, 3]
```

## See Also

[`eigWasm`](eigWasm.md), [`eig`](eig.md), [`spectralRadiusWasm`](../s-2/spectralRadiusWasm.md).
