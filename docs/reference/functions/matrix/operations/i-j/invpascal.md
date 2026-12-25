# invpascal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matlab-constructors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matlab-constructors.ts)

**Surfaces:** functions export

**Usage**

```ts
invpascal(n: number, kind?: InvPascalKind): number[][]
```

**See Also:** [`convolutionMatrix`](../c-2/convolutionMatrix.md) · [`convolution_matrix`](../c-2/convolution_matrix.md) · [`fiedlerCompanion`](../f-h/fiedlerCompanion.md) · [`fiedler_companion`](../f-h/fiedler_companion.md) · [`magic`](../m/magic.md) · [`rosser`](../q-r/rosser.md) · [`toeplitz`](../t-u/toeplitz.md) · [`wilkinson`](../v-w/wilkinson.md)
<!-- END GENERATED -->

Build the inverse Pascal matrix of order `n`.

## Details

- `invpascal(n, kind?)` returns the exact inverse of the `n × n` Pascal triangle matrix: `kind: 'symmetric'` (default) gives the symmetric inverse, `'lower'` and `'upper'` give the signed triangular inverses with alternating signs.
- The arithmetic is exact big-int binomial, so the entries are exact integers.

## Options

- `kind` — `'symmetric'` (default), `'lower'`, or `'upper'`.

## Examples

### Basic Examples

```ts
invpascal(2); // => [[2, -1], [-1, 1]]
```

### Scope

```ts
invpascal(3, 'lower'); // => [[1, 0, 0], [-1, 1, 0], [1, -2, 1]]
```

## See Also

[`HermiteReduce`](../f-h/HermiteReduce.md) reduces the same ring differently, and [`magic`](../m/magic.md) and [`toeplitz`](../t-u/toeplitz.md) build other named matrices.
