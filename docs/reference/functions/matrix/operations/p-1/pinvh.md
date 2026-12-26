# pinvh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/structured-solve/banded-eigen.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/structured-solve/banded-eigen.ts)

**Surfaces:** functions export

**Usage**

```ts
pinvh(A: ComplexOrRealMatrixInput, options: PinvhOptions & { returnRank: true; }): PinvhRankResult
pinvh(A: ComplexOrRealMatrixInput, options?: PinvhOptions & { returnRank?: false; }): number[][] | Complex[][]
```

**See Also:** [`eigBanded`](../e/eigBanded.md) · [`eighTridiagonal`](../e/eighTridiagonal.md) · [`eigvalsBanded`](../e/eigvalsBanded.md) · [`eigvalshTridiagonal`](../e/eigvalshTridiagonal.md)
<!-- END GENERATED -->

Moore-Penrose pseudoinverse of a symmetric or Hermitian matrix.

## Details

- `pinvh(A, options?)` inverts the nonzero eigenvalues of the (one-triangle-read) Hermitian matrix: an eigenvalue counts as zero when its magnitude is at most `atol + rtol · max|λ|` (`atol` default `0`, `rtol` default `n·eps`).
- `returnRank: true` returns `{ B, rank }` with the count of kept eigenvalues.

## Options

- `options.atol` — absolute threshold (default `0`).
- `options.rtol` — relative threshold (default `n·eps`).
- `options.lower` — read the lower triangle (default `true`).
- `options.returnRank` — add the rank to the result.

## Examples

### Basic Examples

```ts
pinvh([
  [2, 0],
  [0, 0],
]); // => [[0.5, 0], [0, 0]]
```

## See Also

[`pagepinv`](pagepinv.md) runs per page, and [`pinv`](../../../functions/typed/p-1/pinv.md) is the general entry.
