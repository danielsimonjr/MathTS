# symmatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-matrix-variables.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-matrix-variables.ts)

**Surfaces:** functions export

**Usage**

```ts
symmatrix(value: string | SymMatrixInput, size: number | readonly [number, number] = 1): SymMatrixExpr
```

**See Also:** [`symfunmatrix`](../s-3/symfunmatrix.md) · [`symfunmatrix2symfun`](symfunmatrix2symfun.md) · [`symmatrix2sym`](symmatrix2sym.md)
<!-- END GENERATED -->

A symbolic matrix variable.

## Details

- `symmatrix(value, size?)` builds the symbolic matrix variable from a name (or evaluates a matrix of entries); `size` is `[rows, columns]` or one number for a square matrix, default `[1, 1]`.
- `symmatrix2sym` writes it with entry names, and `symfunmatrix` builds functions of it.

## Examples

### Basic Examples

```ts
symmatrix('T', 2, 2).size; // => [2, 2]
symmatrix2sym(symmatrix('A', 2).transpose()).toArray()[0][1]; // => 'A2_1'
```

### See Also

`[symmatrix2sym](symmatrix2sym.md)`, `[symfunmatrix](../s-3/symfunmatrix.md)`, `[symMatrix](../s-2/symMatrix.md)`
