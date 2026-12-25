# ArrayExpand

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/array-symbolic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/array-symbolic.ts)

**Surfaces:** functions export

**Usage**

```ts
ArrayExpand(expr: SymbolicArrayExpr): SymbolicArrayExpr
```

**See Also:** [`ArrayDot`](ArrayDot.md) · [`ArrayFilter`](ArrayFilter.md) · [`ArrayResample`](ArrayResample.md) · [`ArrayRules`](ArrayRules.md) · [`ArraySimplify`](ArraySimplify.md) · [`ArraySymbol`](ArraySymbol.md) · [`Arrays`](Arrays.md) · [`ComponentExpand`](../c-1/ComponentExpand.md)
<!-- END GENERATED -->

Expand a symbolic array expression into distributive normal form.

## Details

- `ArrayExpand(expr)` rewrites a symbolic array tree without numeric values: scalar factors distribute over sums, nested scalar factors merge, sums flatten, and double transposes cancel.
- Transposes distribute over sums and reverse dot products (`(A·B)ᵀ = Bᵀ·Aᵀ`), and dot products distribute over sums on either side.
- Zero nodes absorb; a lone surviving term replaces a sum, and a scalar factor of 1 is dropped. Dimensions are preserved so later checks still hold.
- Pair it with [`ArraySimplify`](ArraySimplify.md), which adds symmetry rules and collects like terms.

## Options

- None.

## Examples

### Basic Examples

```ts
const A = ArraySymbol('A', [2, 2]);
const B = ArraySymbol('B', [2, 2]);
ArrayExpand({ kind: 'ArrayTranspose', expr: { kind: 'ArrayDot', left: A, right: B } }).kind; // => 'ArrayDot'
```

### Scope

```ts
const A = ArraySymbol('A', [2, 2]);
const B = ArraySymbol('B', [2, 2]);
const t = ArrayExpand({ kind: 'ArrayTranspose', expr: { kind: 'ArrayDot', left: A, right: B } });
t.left.expr.name; // => 'B'
t.right.expr.name; // => 'A'
```

The expansion reversed the product: `(A·B)ᵀ = Bᵀ·Aᵀ`.

## See Also

[`ArraySimplify`](ArraySimplify.md) adds symmetry rules and collects terms, and [`ComponentExpand`](../c-1/ComponentExpand.md) turns the tree into explicit arrays.
