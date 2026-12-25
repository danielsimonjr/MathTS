# eigvalshTridiagonal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/structured-solve/banded-eigen.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/structured-solve/banded-eigen.ts)

**Surfaces:** functions export

**Usage**

```ts
eigvalshTridiagonal(d: ArrayLike<number>, e: ArrayLike<number>, options?: EigenSelection): number[]
```

**See Also:** [`eigBanded`](eigBanded.md) · [`eighTridiagonal`](eighTridiagonal.md) · [`eigvalsBanded`](eigvalsBanded.md) · [`pinvh`](../p-2/pinvh.md)
<!-- END GENERATED -->

Eigenvalues of a symmetric tridiagonal matrix from its two diagonals.

## Details

- `eigvalshTridiagonal(d, e, options?)` returns ascending eigenvalues only; the same QL method as [`eighTridiagonal`](eighTridiagonal.md) runs on the diagonals without forming the dense matrix.

## Options

- `options.select` / `options.selectRange` — `'a'` all (default), `'v'` value interval `(lo, hi]`, `'i'` index range.

## Examples

### Basic Examples

```ts
eigvalshTridiagonal([2, 2], [1]); // => [1, 3]
```

## See Also

[`eighTridiagonal`](eighTridiagonal.md) adds the vectors.
