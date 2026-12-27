# circulant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/linalg-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/linalg-extra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
circulant(c: Vec): number[][]
circulant(c: VectorMatrix): OutputMatrix
```

**See Also:** [`companion`](companion.md) · [`generalizedEig`](../g-h/generalizedEig.md) · [`logdet`](../l-1/logdet.md) · [`qz`](../q/qz.md) · [`vander`](../t-w/vander.md)
<!-- END GENERATED -->

Circulant matrix from its first column.

## Details

- `circulant(c)` returns the n-by-n matrix whose `(i, j)` entry is `c[(i - j) mod n]`, so each row is the previous one rotated right by one; `c` is the first column.
- A vector-matrix input wraps the result as the matching matrix object.

## Examples

### Basic Examples

```ts
circulant([1, 2, 3]); // => [[1, 3, 2], [2, 1, 3], [3, 2, 1]]
```

## See Also

[`toeplitz`](../../../matrix/operations/t-u/toeplitz.md) of the matrix package shares the displacement structure, and [`vander`](../t-w/vander.md) builds the other classic structured matrix from this module.
