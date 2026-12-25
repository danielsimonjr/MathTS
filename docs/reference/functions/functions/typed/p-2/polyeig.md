# polyeig

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/roots.ts)

**Surfaces:** functions export

**Usage**

```ts
polyeig(...matrices: [readonly NativeMatrixInput<readonly number[][]>[]] | NativeMatrixInput<readonly number[][]>[]): PolyEigResult
```

**See Also:** [`poly`](../p-1/poly.md) · [`polyfromroots`](polyfromroots.md) · [`polyroots`](../p-3/polyroots.md) · [`roots`](../r-2/roots.md)
<!-- END GENERATED -->

Generalized eigenvalues and eigenvectors of a matrix pencil.

## Details

- `A`, `B` — Square matrices of the same size (degree >= 1 needs at least two matrices).
- Returns `{ values, vectors, conditionNumbers }` with per-eigenvalue condition numbers.

## Examples

### Basic Examples

```ts
// polyeig([[2, 1], [1, 2]], [[1, 0], [0, 1]]) gives values and 2-norm eigenvector columns.
// Its values are (-1, -3) up to ordering: the pencil A - lambda*B.
```

## See Also

[[`polyroots`](../p-3/polyroots.md)](../p-3/polyroots.md) is the scalar-coefficient special case.
