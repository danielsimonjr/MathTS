# symEig

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
symEig(A: SymMatrixInput): SymbolicEigResult
```

**See Also:** [`adjoint`](../a-1/adjoint.md) · [`colspace`](../c-1/colspace.md) · [`jordan`](../j-l/jordan.md) · [`logm`](../j-l/logm.md) · [`lu`](../j-l/lu.md) · [`symChol`](symChol.md) · [`symColspace`](symColspace.md) · [`symCond`](symCond.md)
<!-- END GENERATED -->

Exact eigenvalues and eigenvectors of a symbolic matrix.

## Details

- `symEig(A)` returns `{ values, vectors, charPoly }`: the exact eigenvalues as texts or numbers, the columns of eigenvectors, and the characteristic polynomial `det(lambda*I - A)` in `'lambda'`.

## Examples

### Basic Examples

```ts
symEig([
  [2, 0],
  [0, 3],
]).values; // => [2, 3]
symEig([
  [2, 0],
  [0, 3],
]).charPoly; // => 'lambda^2 - 5*lambda + 6'
```

### Scope

```ts
symEig([
  ['a', 0],
  [0, 'b'],
]).values; // => ['(a + b - sqrt(a^2 - 2*a*b + b^2))/2', '(a + b + sqrt(a^2 - 2*a*b + b^2))/2']
```

## See Also

[`symJordan`](symJordan.md), [`jordan`](../j-l/jordan.md), [`symDet`](symDet.md).
