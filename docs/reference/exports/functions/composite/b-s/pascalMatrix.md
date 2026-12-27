# pascalMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/composite/linalg-special-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/composite/linalg-special-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
pascalMatrix(n: number, kind: 'symmetric' | 'lower' | 'upper' = 'symmetric'): number[][]
```

**See Also:** [`HadamardMatrix`](HadamardMatrix.md) · [`blockDiag`](blockDiag.md) · [`dftMatrix`](dftMatrix.md) · [`fiedlerMatrix`](fiedlerMatrix.md) · [`hadamardMatrix`](hadamardMatrix-2.md) · [`hankelMatrix`](hankelMatrix.md) · [`helmertMatrix`](helmertMatrix.md) · [`hilbertMatrix`](hilbertMatrix.md)
<!-- END GENERATED -->

Pascal matrix of binomial coefficients.

## Details

- `'symmetric'` (default) gives `P_ij = C(i+j, i)`; `'lower'` gives `C(i, j)`; `'upper'` is the transpose of `'lower'`.

## Examples

### Basic Examples

```ts
pascalMatrix(3); // => [[1, 1, 1], [1, 2, 3], [1, 3, 6]]
```

### Scope

```ts
pascalMatrix(3, 'lower'); // => [[1, 0, 0], [1, 1, 0], [1, 2, 1]]
```

## See Also

[`hilbertMatrix`](hilbertMatrix.md), [`hadamardMatrix`](hadamardMatrix-2.md), and [`fiedlerMatrix`](fiedlerMatrix.md).
