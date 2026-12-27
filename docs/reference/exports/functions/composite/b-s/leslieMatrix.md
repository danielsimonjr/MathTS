# leslieMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/composite/linalg-special-matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/composite/linalg-special-matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
leslieMatrix(f: Vec, s: Vec): number[][]
```

**See Also:** [`HadamardMatrix`](HadamardMatrix.md) · [`blockDiag`](blockDiag.md) · [`dftMatrix`](dftMatrix.md) · [`fiedlerMatrix`](fiedlerMatrix.md) · [`hadamardMatrix`](hadamardMatrix-2.md) · [`hankelMatrix`](hankelMatrix.md) · [`helmertMatrix`](helmertMatrix.md) · [`hilbertMatrix`](hilbertMatrix.md)
<!-- END GENERATED -->

Leslie matrix from fecundities `f` and survival rates `s`.

## Details

- The first row is `f`; the subdiagonal holds `s`.
- Throws a `RangeError` unless `s.length === f.length − 1`.

## Examples

### Basic Examples

```ts
leslieMatrix([0, 4], [0.5]); // => [[0, 4], [0.5, 0]]
```

### Applications

Project a population of 100 juveniles and 20 adults forward one period. Each adult produces four juveniles, and half the juveniles survive to adulthood.

```ts
const projection = leslieMatrix([0, 4], [0.5]);
multiply(projection, [100, 20]); // => [80, 50]
```

## See Also

[`fiedlerMatrix`](fiedlerMatrix.md), [`blockDiag`](blockDiag.md), and [`helmertMatrix`](helmertMatrix.md).
