# diagsvd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/structured-solve/orthogonal-factors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/structured-solve/orthogonal-factors.ts)

**Surfaces:** functions export

**Usage**

```ts
diagsvd(s: ArrayLike<number>, M: number, N: number): number[][]
```

**See Also:** [`cossin`](../c-2/cossin.md) · [`matrixBalance`](../m-n/matrixBalance.md) · [`orthogonalProcrustes`](../o/orthogonalProcrustes.md) · [`qrMultiply`](../q-r/qrMultiply.md)
<!-- END GENERATED -->

Build a rectangular diagonal matrix from singular values.

## Details

- `diagsvd(s, M, N)` returns the `M × N` matrix with `s[i]` at `(i, i)` and 0 elsewhere; `s.length` must equal `min(M, N)`.
- Pair with `U` and `V` from an SVD to reassemble `U · diagsvd(s, m, n) · Vᵀ`.

## Options

- None.

## Examples

### Basic Examples

```ts
diagsvd([3, 2], 2, 2); // => [[3, 0], [0, 2]]
```

### Scope

```ts
diagsvd([1], 1, 3); // => [[1, 0, 0]]
```

## See Also

[`svdvals`](../s-3/svdvals.md) produces `s`, and [`svd`](../s-2/svd.md) produces the full factorization.
