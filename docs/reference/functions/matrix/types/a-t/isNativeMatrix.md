# isNativeMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/types/Matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/types/Matrix.ts)

**Surfaces:** package root

**Usage**

```ts
isNativeMatrix(value: unknown): value is Matrix<number>
```

<!-- END GENERATED -->

Tell whether a value is a matrix of this package: a `DenseMatrix`, a `SparseMatrix` or a subclass.

## Details

- The type guard reads a prototype brand, so a matrix built from a second copy of the package passes too — one `instanceof` per package copy would not.
- A duck-typed object with the same shape fails: the brand must sit on the prototype chain.
- `DenseMatrix` and `SparseMatrix` both carry the brand, because they are subclasses of the one `Matrix` base class.

## Examples

### Basic Examples

```ts
isNativeMatrix(parallelMatrix([[1]])); // => true
isNativeMatrix([[1]]); // => false
isNativeMatrix({}); // => false
```

## See Also

[`isPackedMatrixDescriptor`](../../operations/i-j/isPackedMatrixDescriptor.md), [`isTensorBoxLike`](../../operations/i-j/isTensorBoxLike.md), [`isTypedScalar`](../../operations/i-j/isTypedScalar.md).
