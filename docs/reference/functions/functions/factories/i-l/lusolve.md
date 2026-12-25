# lusolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-14.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-14.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
lusolve(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
lusolve(...args: unknown[]): unknown
```

**See Also:** [`eigs`](../d-h/eigs.md) · [`nodeToScalar`](../m-r/nodeToScalar.md) · [`scalarToNode`](../s-t/scalarToNode.md) · [`scalarToTex`](../s-t/scalarToTex.md) · [`simplify`](../s-t/simplify.md) · [`simplifyScalar`](../s-t/simplifyScalar.md)
<!-- END GENERATED -->

Solve a linear system through an LU factorization.

## Details

- `lusolve(A, b)` factorizes `A` internally (with pivoting) and solves `A·x = b`; the solution is a column vector, array in arrays of one-element rows and matrix in a column matrix.
- The same result comes back from `lusolve(lup(A), b)` when the factorization is reused for several right-hand sides.
- A singular system throws the numeric error of the underlying solver rather than returning a partial result.

## Examples

### Basic Examples

```ts
lusolve(
  [
    [2, 1],
    [1, 3],
  ],
  [4, 10]
); // => [[0.3999999999999999],[3.2]]
```

## See Also

[`lup`](lup.md) exposes the factorization this function builds, and [`inv`](inv.md) gives the matrix whose product with `b` is the same solution.
