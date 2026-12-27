# generalizedEig

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/linalg-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/linalg-extra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
generalizedEig(AInput: NativeMatrixInput<readonly number[][]>, BInput: NativeMatrixInput<readonly number[][]>): { values: Array<number | { re: number; im: number }>; eigenvectors?: unknown }
```

**See Also:** [`circulant`](../c-1/circulant.md) · [`companion`](../c-1/companion.md) · [`logdet`](../l-1/logdet.md) · [`qz`](../q/qz.md) · [`vander`](../t-w/vander.md)
<!-- END GENERATED -->

Generalized eigenproblem `A v = lambda B v`.

## Details

- `generalizedEig(A, B)` solves the symmetric-definite generalized eigenproblem, returning `{ values, eigenvectors }` where each `{ value, vector }` pair satisfies `A v = value * B v`.
- `B` must be symmetric positive definite for the definiteness assumption; a singular `B` throws.
- The eigenvectors are B-normalized, so `v^T B v = 1` for every returned pair.

## Examples

### Basic Examples

With `B` the identity, the values are the ordinary eigenvalues:

```ts
generalizedEig(
  [
    [2, -1],
    [-1, 2],
  ],
  [
    [1, 0],
    [0, 1],
  ]
).values; // => [1, 3]
```

### Properties and Relations

The paired form exposes the vectors:

```ts
generalizedEig(
  [
    [2, -1],
    [-1, 2],
  ],
  [
    [1, 0],
    [0, 1],
  ]
).eigenvectors[1].vector; // => [0.7071067811865476, -0.7071067811865476]
```

## See Also

The [`eig`](../../../matrix/operations/e/eig.md) of the matrix package handles the ordinary problem, and [`svds`](../s-3/svds.md) reads singular values of the same operators.
