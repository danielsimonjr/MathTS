# ArraySimplify

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/array-symbolic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/array-symbolic.ts)

**Surfaces:** functions export

**Usage**

```ts
ArraySimplify(expr: SymbolicArrayExpr): SymbolicArrayExpr
```

**See Also:** [`ArrayDot`](ArrayDot.md) · [`ArrayExpand`](ArrayExpand.md) · [`ArrayFilter`](ArrayFilter.md) · [`ArrayResample`](ArrayResample.md) · [`ArrayRules`](ArrayRules.md) · [`ArraySymbol`](ArraySymbol.md) · [`Arrays`](Arrays.md) · [`ComponentExpand`](../c-1/ComponentExpand.md)
<!-- END GENERATED -->

Expand a symbolic array expression and apply the symmetry rules.

## Details

- `ArraySimplify(expr)` runs the expansion of [`ArrayExpand`](ArrayExpand.md) first, then applies the symmetry rules: the transpose of an `'Antisymmetric'` symbol becomes its negative, the transpose of a `'Symmetric'` one returns it unchanged, and a transpose of a delta swaps its two axes.
- Dot products drop an identity literal operand and cancel nested scale factors; sums collect like terms through a structural key and drop those whose scalar cancels to `0`.
- Zero nodes absorb, single-term sums unwrap, and a lone scalar factor 1 drops.

## Options

- None.

## Examples

### Basic Examples

```ts
const A = ArraySymbol('A', [2, 2]);
const t = ArraySimplify({
  kind: 'ArrayDot',
  left: {
    kind: 'ArrayLiteral',
    value: [
      [1, 0],
      [0, 1],
    ],
    dims: [2, 2],
  },
  right: A,
});
t.kind; // => 'ArraySymbol'
t.name; // => 'A'
```

### Scope

```ts
const S = ArraySymbol('S', [2, 2], 'Reals', 'Symmetric');
ArraySimplify({ kind: 'ArrayTranspose', expr: S }).kind; // => 'ArraySymbol'
```

## See Also

[`ArrayExpand`](ArrayExpand.md) is the symmetry-free expansion, and [`ComponentExpand`](../c-1/ComponentExpand.md) evaluates the tree into arrays.
