# Arrays

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/array-symbolic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/array-symbolic.ts)

**Surfaces:** functions export

**Usage**

```ts
Arrays(dims: readonly number[], domain?: ArrayDomainName, symmetry?: ArraySymmetryName): ArrayDomainSpec
```

**See Also:** [`ArrayDot`](ArrayDot.md) · [`ArrayExpand`](ArrayExpand.md) · [`ArrayFilter`](ArrayFilter.md) · [`ArrayResample`](ArrayResample.md) · [`ArrayRules`](ArrayRules.md) · [`ArraySimplify`](ArraySimplify.md) · [`ArraySymbol`](ArraySymbol.md) · [`ComponentExpand`](../c-1/ComponentExpand.md)
<!-- END GENERATED -->

Build an array-domain descriptor with a membership test.

## Details

- `Arrays(dims, domain?, symmetry?)` returns `{ kind: 'Arrays', dims, domain, symmetry, contains }`, the descriptor that states which arrays an expression ranges over.
- `contains(value)` parses `value` as a complex N-D array, requires the shape to equal `dims`, and then checks the domain: `'Reals'` needs zero imaginary parts and `'Integers'` needs integer real parts. `'Complexes'` accepts any finite entry.
- A declared symmetry other than `'None'` requires a square 2-D array and checks it within `1e-12` of the entry size: `'Symmetric'` means `A = Aᵀ`, `'Antisymmetric'` means `Re(A) = -Re(Aᵀ)` and `Im(A) = Im(Aᵀ)`, and `'Hermitian'` is the conjugate form.
- Any parse failure makes `contains` return `false` rather than throw.

## Options

- `domain` — `'Reals'`, `'Integers'`, or `'Complexes'` (default `'Reals'`).
- `symmetry` — `'None'`, `'Symmetric'`, `'Antisymmetric'`, or `'Hermitian'` (default `'None'`).

## Examples

### Basic Examples

```ts
Arrays([2, 2]).contains([
  [1, 2],
  [3, 4],
]); // => true
```

```ts
Arrays([2, 2], 'Integers').contains([
  [1.5, 2],
  [3, 4],
]); // => false
```

```ts
Arrays([2, 2], 'Reals', 'Symmetric').contains([
  [1, 2],
  [2, 3],
]); // => true
```

## See Also

[`ArraySymbol`](ArraySymbol.md) builds the symbolic leaf and [`SymmetrizedArray`](../s-1/SymmetrizedArray.md) builds a concrete array with declared symmetry.
