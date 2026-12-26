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

Exact inverse of the `n × n` Hilbert matrix, from a closed-form integer formula.

## Details

- Returns the inverse with integer entries, avoiding the floating-point ill-conditioning of `hilbertMatrix`.
- Computed directly from binomial coefficients; no matrix inversion is performed.

## Examples

### Basic Examples

```ts
invHilbertMatrix(2); // => [[4, -6], [-6, 12]]
```

## See Also

[`hilbertMatrix`](hilbertMatrix.md), [`pascalMatrix`](pascalMatrix.md), and [`hankelMatrix`](hankelMatrix.md).
