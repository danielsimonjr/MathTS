# invHilbertMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/composite/linalg-special-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/composite/linalg-special-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
invHilbertMatrix(n: number): number[][]
```

**See Also:** [`HadamardMatrix`](HadamardMatrix.md) · [`blockDiag`](blockDiag.md) · [`dftMatrix`](dftMatrix.md) · [`fiedlerMatrix`](fiedlerMatrix.md) · [`hadamardMatrix`](hadamardMatrix-2.md) · [`hankelMatrix`](hankelMatrix.md) · [`helmertMatrix`](helmertMatrix.md) · [`hilbertMatrix`](hilbertMatrix.md)
<!-- END GENERATED -->

Construct the inverse of the Hilbert matrix from binomial coefficients.

## Details

- The closed form gives integer entries and avoids numerically inverting an ill-conditioned matrix.
- The entries use JavaScript numbers. Large entries can exceed the safe integer range and lose precision.

## Examples

### Basic Examples

```ts
invHilbertMatrix(2); // => [[4, -6], [-6, 12]]
```

### Properties and Relations

Check the closed form by multiplying by the original matrix.

```ts
multiply(hilbertMatrix(2), invHilbertMatrix(2)); // => [[1, 0], [0, 1]]
```

## See Also

[`hilbertMatrix`](hilbertMatrix.md), [`pascalMatrix`](pascalMatrix.md), and [`hankelMatrix`](hankelMatrix.md).
