# matrixLieBracket

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-lie`](https://github.com/danielsimonjr/MathTS/blob/main/lie/README.md)

**Source:** [`lie/src/matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/lie/src/matrices.ts)

**Surfaces:** package root

**Usage**

```ts
matrixLieBracket(x: LieMatrix, y: LieMatrix): bigint[][]
```

**See Also:** [`analyzeLieAlgebra`](analyzeLieAlgebra.md)
<!-- END GENERATED -->

Compute the matrix commutator XY − YX exactly.

## Details

The inputs are square matrices of bigint entries of the same size, up to 32 rows. The order of multiplication determines the sign.

## Examples

### Basic Examples

```ts
const e = [
  [0n, 1n],
  [0n, 0n],
];
const f = [
  [0n, 0n],
  [1n, 0n],
];
matrixLieBracket(e, f); // => [[1n, 0n], [0n, -1n]]
```

### Properties and Relations

Every matrix commutes with itself.

```ts
const x = [
  [1n, 2n],
  [3n, 4n],
];
matrixLieBracket(x, x); // => [[0n, 0n], [0n, 0n]]
```
