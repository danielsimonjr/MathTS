# symfunmatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-matrix-variables.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-matrix-variables.ts)

**Surfaces:** functions export

**Usage**

```ts
symfunmatrix(formula: SymMatrixOperand, inputs: SymMatrixExpr | readonly SymMatrixExpr[], name = 'f'): SymMatrixFunction
```

**See Also:** [`symfunmatrix2symfun`](../s-4/symfunmatrix2symfun.md) · [`symmatrix`](../s-4/symmatrix-2.md) · [`symmatrix2sym`](../s-4/symmatrix2sym.md)
<!-- END GENERATED -->

Build a symbolic function whose inputs are matrix variables.

## Details

- `symfunmatrix(formula, inputs, name?)` builds the `SymMatrixFunction` of the matrix variables built by `symmatrix`; `call(...)` applies it and `toArray()` reads the entries.
- Each input must be a matrix variable from `symmatrix`.

## Examples

### Basic Examples

A scalar determinant is stored as a one-by-one array of symbolic expressions.

```ts
const A = symmatrix('A', 2);
const determinant = symfunmatrix(A.det(), [A]);
determinant
  .call([
    [2, 0],
    [0, 3],
  ])
  .toArray(); // => [['6']]
```

## See Also

[`symfunmatrix2symfun`](../s-4/symfunmatrix2symfun.md), [`symmatrix`](../s-4/symmatrix-2.md), [`symfun`](symfun.md)
