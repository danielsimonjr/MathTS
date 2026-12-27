# dftMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/composite/linalg-special-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/composite/linalg-special-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
dftMatrix(n: number, opts: { scale?: 'none' | 'sqrtn' | 'n' } = {}): Complex[][]
```

**See Also:** [`HadamardMatrix`](HadamardMatrix.md) · [`blockDiag`](blockDiag.md) · [`fiedlerMatrix`](fiedlerMatrix.md) · [`hadamardMatrix`](hadamardMatrix-2.md) · [`hankelMatrix`](hankelMatrix.md) · [`helmertMatrix`](helmertMatrix.md) · [`hilbertMatrix`](hilbertMatrix.md) · [`invHilbertMatrix`](invHilbertMatrix.md)
<!-- END GENERATED -->

Discrete Fourier transform matrix `F_jk = exp(-2·π·i·j·k/n)` times a normalization.

## Details

- Returns an `n × n` matrix of `Complex` entries.
- `scale` is `'none'` (default, factor 1), `'sqrtn'` (`1/sqrt(n)`), or `'n'` (`1/n`).

## Examples

### Basic Examples

```ts
dftMatrix(2)[0][0].re; // => 1
dftMatrix(2)[1][1].re; // => -1
```

### Options

Set the zero-frequency row to averaging weights with `scale: 'n'`.

```ts
dftMatrix(4, { scale: 'n' })[0].map((z) => z.re); // => [0.25, 0.25, 0.25, 0.25]
```

## See Also

[`hadamardMatrix`](hadamardMatrix-2.md), [`helmertMatrix`](helmertMatrix.md), and [`hankelMatrix`](hankelMatrix.md).
