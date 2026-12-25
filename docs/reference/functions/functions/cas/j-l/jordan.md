# jordan

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-matrix/symbolic-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-matrix/symbolic-matrix.ts)

**Surfaces:** functions export

**Usage**

```ts
jordan(A: readonly (readonly number[])[] | DenseMatrix): JordanResult
jordan(A: SymMatrixInput): SymbolicJordanResult
jordan(A: readonly (readonly number[])[] | DenseMatrix | SymMatrixInput): JordanResult | SymbolicJordanResult
```

**See Also:** [`adjoint`](../a-1/adjoint.md) · [`colspace`](../c-1/colspace.md) · [`logm`](logm.md) · [`lu`](lu.md) · [`symChol`](../s-2/symChol.md) · [`symColspace`](../s-2/symColspace.md) · [`symCond`](../s-2/symCond.md) · [`symCtranspose`](../s-2/symCtranspose.md)
<!-- END GENERATED -->

The Jordan form (unified name).

## Details

- `jordan(A)` computes the Jordan normal form of the numeric or symbolic square matrix and returns `{ J, P }` with `A*P = P*J`.

## Examples

### Basic Examples

```ts
jordan([
  [0, 1],
  [0, 0],
]).J; // => [[0, 1], [0, 0]]
```

## See Also

[`symJordan`](../s-2/symJordan.md), [`symEig`](../s-2/symEig.md), [`logm`](logm.md).
