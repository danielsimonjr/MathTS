# nullspace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/other.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/other.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
nullspace(AInput: NativeMatrixInput<number[][]>): number[][]
```

**See Also:** [`chebyshevApprox`](../c-2/chebyshevApprox.md) · [`linprog`](../l-3/linprog.md) · [`padeApproximant`](../p-1/padeApproximant.md) · [`quadprog`](../q/quadprog.md) · [`rank`](../r-1/rank.md) · [`residue`](../r-1/residue.md) · [`solvePDE`](../s-2/solvePDE.md)
<!-- END GENERATED -->

Basis of the null space of a matrix.

## Details

- `A` — Coordinate matrix; each returned vector satisfies `A*v = 0`.

## Examples

### Basic Examples

```ts
nullspace([
  [1, 0],
  [0, 0],
]); // => [[0, 1]]
```

## See Also

[[`rank`](../r-1/rank.md)](../r-1/rank.md) and [`matrixRank`](../m-1/matrixRank.md).
