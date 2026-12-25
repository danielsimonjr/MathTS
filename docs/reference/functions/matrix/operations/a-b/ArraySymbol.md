# ArraySymbol

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/array-symbolic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/array-symbolic.ts)

**Surfaces:** functions export

**Usage**

```ts
ArraySymbol(name: string, dims: readonly number[], domain?: ArrayDomainName, symmetry?: ArraySymmetryName): ArraySymbolExpr
```

**See Also:** [`ArrayDot`](ArrayDot.md) · [`ArrayExpand`](ArrayExpand.md) · [`ArrayFilter`](ArrayFilter.md) · [`ArrayResample`](ArrayResample.md) · [`ArrayRules`](ArrayRules.md) · [`ArraySimplify`](ArraySimplify.md) · [`Arrays`](Arrays.md) · [`ComponentExpand`](../c-1/ComponentExpand.md)
<!-- END GENERATED -->

Build a named symbolic array expression node with domain and symmetry.

## Details

- `ArraySymbol(name, dims, domain?, symmetry?)` returns `{ kind: 'ArraySymbol', name, dims, domain, symmetry }`, the leaf of the symbolic array algebra in this package.
- `name` must be a non-empty string, and each dimension a non-negative integer; otherwise the call throws.
- `domain` defaults to `'Reals'` and `symmetry` to `'None'`; see Options for the accepted values.

## Options

- `domain` — `'Reals'`, `'Integers'`, or `'Complexes'` (default `'Reals'`).
- `symmetry` — `'None'`, `'Symmetric'`, `'Antisymmetric'`, or `'Hermitian'` (default `'None'`).

## Examples

### Basic Examples

```ts
const s = ArraySymbol('S', [2, 2]);
s.kind; // => 'ArraySymbol'
s.dims; // => [2, 2]
```

### Scope

```ts
const s = ArraySymbol('R', [3, 3], 'Complexes', 'Hermitian');
s.domain; // => 'Complexes'
s.symmetry; // => 'Hermitian'
```

## See Also

[`Arrays`](Arrays.md) builds the matching domain descriptor and [`MatrixSymbol`](../m-n/MatrixSymbol.md), [`VectorSymbol`](../v-w/VectorSymbol.md) build the matrix and vector variants.
