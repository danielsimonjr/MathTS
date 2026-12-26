# symmatrix2sym

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-matrix-variables.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-matrix-variables.ts)

**Surfaces:** functions export

**Usage**

```ts
symmatrix2sym(X: SymMatrixExpr): SymbolicMatrix
```

**See Also:** [`symfunmatrix`](../s-3/symfunmatrix.md) · [`symfunmatrix2symfun`](symfunmatrix2symfun.md) · [`symmatrix`](symmatrix-2.md)
<!-- END GENERATED -->

A matrix expression with scalar symbols.

## Details

- `symmatrix2sym(X)` writes the matrix expression with the entry names (`A1_1`, `A1_2`, ...) and carries out the operations; the result is a `SymbolicMatrix`.

## Examples

### Basic Examples

```ts
symmatrix2sym(symmatrix('A', 2).transpose()).toArray()[1][0]; // => 'A1_2'
```

## See Also

[`symmatrix`](symmatrix-2.md), [`symmatrix2sym`](symmatrix2sym.md) and [`symfunmatrix`](../s-3/symfunmatrix.md) compose; see [`symfun`](../s-3/symfun.md), [`symMatrix`](../s-2/symMatrix.md)
