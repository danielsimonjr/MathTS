# symMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
symMatrix(entries: SymMatrixInput): SymbolicMatrix
```

**See Also:** [`adjoint`](../a-1/adjoint.md) · [`colspace`](../c-1/colspace.md) · [`jordan`](../j-l/jordan.md) · [`logm`](../j-l/logm.md) · [`lu`](../j-l/lu.md) · [`symChol`](symChol.md) · [`symColspace`](symColspace.md) · [`symCond`](symCond.md)
<!-- END GENERATED -->

A symbolic matrix builder.

## Details

- `symMatrix(entries)` builds the `SymbolicMatrix` from a 2D array of numbers, SymExprs or expression strings; `symMatrix(A)` copies an existing matrix. The instance carries `rows`, `cols` and `entries`.
- `symMatrix(A)` with one square matrix argument returns the simplified determinant text through the `det` overload.

## Examples

### Basic Examples

```ts
symMatrix([
  [1, 'x'],
  [0, 1],
]).entries; // => [['1', 'x'], ['0', '1']]
```

### See Also

`[sym](sym.md)`, `[symDet](symDet.md)`, `[symCtranspose](symCtranspose.md)`
