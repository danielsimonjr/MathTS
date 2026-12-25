# symJordan

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
symJordan(A: SymMatrixInput): SymbolicJordanResult
```

**See Also:** [`adjoint`](../a-1/adjoint.md) · [`colspace`](../c-1/colspace.md) · [`jordan`](../j-l/jordan.md) · [`logm`](../j-l/logm.md) · [`lu`](../j-l/lu.md) · [`symChol`](symChol.md) · [`symColspace`](symColspace.md) · [`symCond`](symCond.md)
<!-- END GENERATED -->

The Jordan form of a symbolic matrix.

## Details

- `symJordan(A)` returns `{ J, P }` with the Jordan normal form and the generalized eigenvector matrix satisfying `A*P = P*J`.

## Examples

### Basic Examples

```ts
symJordan([
  [1, 1],
  [0, 1],
]).J; // => [['1', '1'], ['0', '1']]
symJordan([
  [1, 1],
  [0, 1],
]).P; // => [['1', '0'], ['0', '1']]
```

## See Also

[`symEig`](symEig.md), [`jordan`](../j-l/jordan.md), [`symExpm`](symExpm.md).
