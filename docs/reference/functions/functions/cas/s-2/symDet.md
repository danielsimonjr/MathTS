# symDet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
symDet(A: SymMatrixInput): string
```

**See Also:** [`adjoint`](../a-1/adjoint.md) · [`colspace`](../c-1/colspace.md) · [`jordan`](../j-l/jordan.md) · [`logm`](../j-l/logm.md) · [`lu`](../j-l/lu.md) · [`symChol`](symChol.md) · [`symColspace`](symColspace.md) · [`symCond`](symCond.md)
<!-- END GENERATED -->

The determinant of a symbolic matrix.

## Details

- `symDet(A)` returns the simplified symbolic determinant of the square matrix, exact in its parameters.

## Examples

### Basic Examples

```ts
symDet([
  [1, 2],
  [3, 4],
]); // => '-2'
symDet([
  ['a', 'b'],
  ['c', 'd'],
]); // => 'a*d - b*c'
```

## See Also

[`symInv`](symInv.md), [`adjoint`](../a-1/adjoint.md), [`symCond`](symCond.md).
