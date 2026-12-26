# TensorWedge

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/symmetrized-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/symmetrized-array.ts)

**Surfaces:** functions export

**Usage**

```ts
TensorWedge(...tensors: readonly (PageArrayInput | SymmetrizedArrayObject | number)[]): SymmetrizedArrayObject
```

**See Also:** [`Symmetrize`](../s-1/Symmetrize.md) · [`SymmetrizedArray`](../s-1/SymmetrizedArray.md)
<!-- END GENERATED -->

Antisymmetrize the product of arrays (the wedge / exterior product).

## Details

- `TensorWedge(...tensors)` flattens each operand, multiplies them out, and projects the result to the `'Antisymmetric'` symmetry class with the factorial normalization; a plain number multiplies the running product.
- The result is a `SymmetrizedArray` object; fully antisymmetrized arrays collapse when their dimension is too small to hold a nonzero value.

## Options

- None.

## Examples

### Basic Examples

```ts
TensorWedge([1, 0], [0, 1]).rules; // => [{ index: [0, 1], value: 1 }]
```

## See Also

[`Symmetrize`](../s-1/Symmetrize.md) projects to any class, and [`cross`](../../../functions/factories/a-c/cross.md)-style products in `functions` are the `3`-dimensional special case.
