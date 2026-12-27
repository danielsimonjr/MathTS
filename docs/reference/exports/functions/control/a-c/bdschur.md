# bdschur

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/block-schur.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/block-schur.ts)

**Surfaces:** functions export

**Usage**

```ts
bdschur(A: ControlMatrixInput, condmax = 1e4): BlockSchurResult
```

**See Also:** [`modalreal`](../l-m/modalreal.md)
<!-- END GENERATED -->

Block-diagonal Schur decomposition `A = T B T^-1`.

## Details

- `B` is block diagonal with quasi-upper-triangular Schur blocks.
- A block is split off only while the decoupling transformation stays bounded, so nearly repeated eigenvalues share a block.
- `condmax` limits the squared norm of each Sylvester solution and defaults to `1e4`.
- Returns `{ T, Ti, B, blks }`, and `T` is well conditioned relative to an eigenvector matrix.
- A matrix with two distinct real eigenvalues gives two blocks of size one.

## Examples

### Basic Examples

```ts
bdschur([
  [1, 1],
  [0, 2],
]).blks; // => [1,1]
```

## See Also

[`modalreal`](../l-m/modalreal.md), [`canon`](canon.md), [`dsort`](../d/dsort.md).
