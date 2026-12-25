# eigs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-14.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-14.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
eigs(value: readonly (readonly ScalarValue[])[], opts?: { eigenvectors?: boolean; matricize?: boolean; }): SpectralResult<ScalarValue[]>
eigs(value: BridgeMatrix, opts?: { eigenvectors?: boolean; matricize?: boolean; }): SpectralResult<BridgeMatrix | ScalarValue[]>
eigs(value: unknown, options?: unknown): SpectralResult<BridgeMatrix | ScalarValue[]>
```

**See Also:** [`lusolve`](../i-l/lusolve.md) · [`nodeToScalar`](../m-r/nodeToScalar.md) · [`scalarToNode`](../s-t/scalarToNode.md) · [`scalarToTex`](../s-t/scalarToTex.md) · [`simplify`](../s-t/simplify.md) · [`simplifyScalar`](../s-t/simplifyScalar.md)
<!-- END GENERATED -->

Eigenvalues and eigenvectors of a square matrix.

## Details

- The result is `{ values, eigenvectors }`; `values` holds the eigenvalues (numbers for a real result, `Complex` when any eigenvalue is complex, `BigNumber` for a BigNumber matrix), and `eigenvectors` holds `{ value, vector }` pairs ready for iteration.
- `opts.eigenvectors: false` skips the vectors and returns only `values`, which is faster when they are not needed; `opts.matricize` keeps the vector input of a matrix container in its storage.
- The matrix must be square; a `BigNumber` matrix computes exactly through the decimal layer, and a matrix container input returns its values in that container's shape.

## Examples

### Basic Examples

```ts
eigs([
  [2, 0],
  [0, 5],
]).values; // => [2,5]
eigs([
  [2, 0],
  [0, 5],
]).eigenvectors[0]; // => { "value": 2, "vector": [1, 0] }
eigs(
  [
    [2, 0],
    [0, 5],
  ],
  { eigenvectors: false }
).values; // => [2,5]
```

## See Also

[`lusolve`](../i-l/lusolve.md) solves the systems that arise from the eigenvector equations, and [`sqrtm`](../s-t/sqrtm.md) builds a matrix function on the decomposition.
