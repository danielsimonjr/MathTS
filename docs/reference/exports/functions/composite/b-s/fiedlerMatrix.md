# fiedlerMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/composite/linalg-special-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/composite/linalg-special-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
fiedlerMatrix(a: Vec): number[][]
```

**See Also:** [`HadamardMatrix`](HadamardMatrix.md) · [`blockDiag`](blockDiag.md) · [`dftMatrix`](dftMatrix.md) · [`hadamardMatrix`](hadamardMatrix-2.md) · [`hankelMatrix`](hankelMatrix.md) · [`helmertMatrix`](helmertMatrix.md) · [`hilbertMatrix`](hilbertMatrix.md) · [`invHilbertMatrix`](invHilbertMatrix.md)
<!-- END GENERATED -->

Fiedler matrix of a vector, with entries `F_ij = |a_i − a_j|`.

## Details

- Symmetric with a zero diagonal; each entry is the absolute difference of two vector entries.

## Examples

### Basic Examples

```ts
fiedlerMatrix([1, 3, 6]); // => [[0, 2, 5], [2, 0, 3], [5, 3, 0]]
```

### Applications

Compute pairwise travel times between stops marked in minutes along a route.

```ts
fiedlerMatrix([0, 7, 11])[1]; // => [7, 0, 4]
```

## See Also

[`hankelMatrix`](hankelMatrix.md), [`hilbertMatrix`](hilbertMatrix.md), and [`pascalMatrix`](pascalMatrix.md).
