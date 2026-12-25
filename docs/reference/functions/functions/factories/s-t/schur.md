# schur

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-16.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-16.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
schur(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
schur(...args: unknown[]): unknown
```

**See Also:** [`rotationMatrix`](../m-r/rotationMatrix.md)
<!-- END GENERATED -->

Real Schur decomposition of a square matrix.

## Details

- The result is `{ U, T }`: the orthonormal `U` and the upper triangular `T` with `A = U·T·U'`. For a real symmetric input the eigenvalues sit on the diagonal of `T` (up to floating-point noise).
- An array input returns plain array factors, a matrix input matrix factors with `.toArray()`.
- The sparse path inside this decomposition builds on the [`csChol`](../a-c/csChol.md) family when the input shape allows it.

## Examples

### Basic Examples

```ts
const { U, T } = schur([
  [2, 1],
  [1, 3],
]);
T[0][0]; // => 1.381966011250105
T[1][1]; // => 3.6180339887498945
U[0][0]; // => -0.8506508083520399
```

## See Also

[`eigs`](../d-h/eigs.md) reads the same eigenvalues straight out of the diagonal, and [`qr`](../m-r/qr.md) is the orthogonal step the iteration reuses.
