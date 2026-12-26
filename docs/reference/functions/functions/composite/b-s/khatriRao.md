# khatriRao

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/composite/linalg-special-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/composite/linalg-special-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
khatriRao(AInput: NativeMatrixInput<number[][]>, BInput: NativeMatrixInput<number[][]>): number[][]
```

**See Also:** [`HadamardMatrix`](HadamardMatrix.md) · [`blockDiag`](blockDiag.md) · [`dftMatrix`](dftMatrix.md) · [`fiedlerMatrix`](fiedlerMatrix.md) · [`hadamardMatrix`](hadamardMatrix-2.md) · [`hankelMatrix`](hankelMatrix.md) · [`helmertMatrix`](helmertMatrix.md) · [`hilbertMatrix`](hilbertMatrix.md)
<!-- END GENERATED -->

Khatri-Rao (column-wise Kronecker) product of two matrices.

## Details

- For `A` (`p × k`) and `B` (`q × k`), returns a `(p·q) × k` matrix whose row `i·q + j` is `A[i]` elementwise-times `B[j]`.
- Throws a `RangeError` when the column counts differ.

## Examples

### Basic Examples

```ts
khatriRao([[1, 2]], [[3, 4]]); // => [[3, 8]]
```

## See Also

[`blockDiag`](blockDiag.md), [`multiply`](../../../arithmetic/arith-dispatch/m-s/multiply.md), and [`kron`](../../factories/i-l/kron.md).
