# ComponentExpand

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/array-symbolic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/array-symbolic.ts)

**Surfaces:** functions export

**Usage**

```ts
ComponentExpand(expr: SymbolicArrayExpr, bindings?: Readonly<Record<string, PageArrayInput>>): unknown
```

**See Also:** [`ArrayDot`](../a-b/ArrayDot.md) · [`ArrayExpand`](../a-b/ArrayExpand.md) · [`ArrayFilter`](../a-b/ArrayFilter.md) · [`ArrayResample`](../a-b/ArrayResample.md) · [`ArrayRules`](../a-b/ArrayRules.md) · [`ArraySimplify`](../a-b/ArraySimplify.md) · [`ArraySymbol`](../a-b/ArraySymbol.md) · [`Arrays`](../a-b/Arrays.md)
<!-- END GENERATED -->

Evaluate a symbolic array expression into explicit nested arrays or indexed labels.

## Details

- `ComponentExpand(expr, bindings?)` evaluates the symbolic array tree: `ArrayLiteral`, `ArrayScale`, `ArrayAdd`, `ArrayTranspose`, `ArrayDot`, `ArrayZero`, and `ArrayDelta` nodes become concrete nested number arrays, and an `ArraySymbol` reads its value from `bindings[name]`.
- A pure unbound `ArraySymbol` returns string labels `name[i,j,...]` instead of numbers — the Mathematica indexed-component view.
- Nodes are simplified first (`ArraySimplify`), so identity products and symmetric transposes collapse before evaluation; shapes must agree where the algebra requires it.

## Options

- None.

## Examples

### Basic Examples

```ts
ComponentExpand(ArraySymbol('A', [2, 2]))[1][0]; // => 'A[1,0]'
```

### Scope

```ts
const A = ArraySymbol('A', [2, 2]);
ComponentExpand(
  {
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
  },
  {
    A: [
      [2, 0],
      [0, 3],
    ],
  }
); // => [[2, 0], [0, 3]]
```

## See Also

[`ArraySimplify`](../a-b/ArraySimplify.md) collects terms before evaluation, and [`ArraySymbol`](../a-b/ArraySymbol.md) builds the symbols it binds.
