# hadamardMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/composite/linalg-special-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/composite/linalg-special-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
hadamardMatrix(n: number, options: HadamardMatrixOptions = {}): number[][]
```

**See Also:** [`HadamardMatrix`](HadamardMatrix.md) · [`blockDiag`](blockDiag.md) · [`dftMatrix`](dftMatrix.md) · [`fiedlerMatrix`](fiedlerMatrix.md) · [`hankelMatrix`](hankelMatrix.md) · [`helmertMatrix`](helmertMatrix.md) · [`hilbertMatrix`](hilbertMatrix.md) · [`invHilbertMatrix`](invHilbertMatrix.md)
<!-- END GENERATED -->

Hadamard matrix of order `n` by the Sylvester construction.

## Details

- `n` must be a power of 2.
- `normalized` (default `false`) divides every entry by `sqrt(n)`.
- `order` is `'natural'` (default), `'sequency'`/`'walsh'`, or `'dyadic'`.

## Examples

### Basic Examples

```ts
hadamardMatrix(2); // => [[1, 1], [1, -1]]
```

### Scope

```ts
hadamardMatrix(2, { normalized: true }); // => [[0.7071067811865475, 0.7071067811865475], [0.7071067811865475, -0.7071067811865475]]
```

## See Also

[`HadamardMatrix`](HadamardMatrix.md), [`dftMatrix`](dftMatrix.md), and [`helmertMatrix`](helmertMatrix.md).
