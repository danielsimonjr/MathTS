# qz

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/linalg-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/linalg-extra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
qz(AInput: NativeMatrixInput<readonly number[][]>, BInput: NativeMatrixInput<readonly number[][]>): { AA: number[][]; BB: number[][]; Q: number[][]; Z: number[][] }
```

**See Also:** [`circulant`](../c-1/circulant.md) · [`companion`](../c-1/companion.md) · [`generalizedEig`](../g-h/generalizedEig.md) · [`logdet`](../l-1/logdet.md) · [`vander`](../t-w/vander.md)
<!-- END GENERATED -->

QZ (generalized Schur) decomposition of a matrix pencil.

## Details

- `qz(A, B)` factorizes the pair as `Q A Z = AA`, `Q B Z = BB` with unitary `Q`, `Z` and upper triangular `AA`, `BB` — the pencil form the generalized eigenvalues `diag(AA) / diag(BB)` fall out of.
- The result `{ AA, BB, Q, Z }` carries the four factors; a zero pivot in `BB` marks an infinite generalized eigenvalue.

## Examples

### Basic Examples

A simple pair and its triangular factors:

```ts
const r = qz(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [2, 1],
    [1, 3],
  ]
);
r.AA[1][0]; // => 0
r.BB[1][0]; // => 0
```

## See Also

[`generalizedEig`](../g-h/generalizedEig.md) answers in eigenpairs, and the matrix package's [`eig`](../../../matrix/operations/e/eig.md) handles the ordinary problem.
