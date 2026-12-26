# laplacianMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/laplacian.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/laplacian.ts)

**Surfaces:** functions export

**Usage**

```ts
laplacianMatrix(adjacencyInput: NativeMatrixInput<readonly number[][]>, opts?: { normalized?: boolean; }): number[][]
```

<!-- END GENERATED -->

Graph Laplacian of an adjacency matrix, bridging graph theory and linear algebra.

## Details

- Returns the combinatorial Laplacian `L = D − A` by default: diagonal entries carry each vertex's degree, off-diagonal entries carry `−A[i][j]`.
- With `{ normalized: true }` returns the symmetric normalized Laplacian `L_sym = I − D^(−1/2) A D^(−1/2)`. An isolated vertex (degree `0`) keeps a plain `1` on its diagonal.
- The adjacency input goes through `NativeMatrixInput` conversion, so a matrix object is accepted where a plain 2-D number array is shown.
- Eigen-analysis of the result (Fiedler vector, spectral clustering) stays with the caller, for example through the `eigs` of `@danielsimonjr/mathts-matrix`.

## Examples

### Basic Examples

```ts
laplacianMatrix([
  [0, 1, 1],
  [1, 0, 0],
  [1, 0, 0],
]); // => [[2, -1, -1], [-1, 1, 0], [-1, 0, 1]]
```

### Scope

```ts
laplacianMatrix(
  [
    [0, 1, 0],
    [1, 0, 1],
    [0, 1, 0],
  ],
  { normalized: true }
); // => [[1, -0.7071067811865475, 0], [-0.7071067811865475, 1, -0.7071067811865475], [0, -0.7071067811865475, 1]]
```

### Properties and Relations

```ts
const l = laplacianMatrix([
  [0, 1],
  [1, 0],
]);
l[0].reduce((s, v) => s + v, 0); // => 0
l[1].reduce((s, v) => s + v, 0); // => 0
```

Every row of a Laplacian sums to `0`; the all-ones vector is an eigenvector with eigenvalue `0`.

## See Also

Eigen-analysis of the result uses the [`eigs`](../../../functions/factories/d-h/eigs.md) of `@danielsimonjr/mathts-matrix`.
