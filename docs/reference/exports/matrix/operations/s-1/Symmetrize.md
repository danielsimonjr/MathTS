# Symmetrize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/symmetrized-array.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/symmetrized-array.ts)

**Surfaces:** functions export

**Usage**

```ts
Symmetrize(tensor: PageArrayInput, symmetry?: ArraySymmetry): SymmetrizedArrayObject
```

**See Also:** [`SymmetrizedArray`](SymmetrizedArray.md) · [`TensorWedge`](../t-u/TensorWedge.md)
<!-- END GENERATED -->

Project an array onto a symmetry class.

## Details

- `Symmetrize(tensor, symmetry?)` returns a `SymmetrizedArray` object of the projected array: the rules list the independent entries after the group action of the symmetries (default `'Symmetric'`), with signs and conjugations from the class.

## Options

- `symmetry` — the `ArraySymmetry` specification (default `'Symmetric'`).

## Examples

### Basic Examples

```ts
Symmetrize([
  [1, 2],
  [3, 4],
]).rules; // => [{ index: [0, 0], value: 1 }, { index: [0, 1], value: 2.5 }, { index: [1, 1], value: 4 }]
```

## See Also

[`SymmetrizedArray`](SymmetrizedArray.md) builds one from rules directly, and [`TensorWedge`](../t-u/TensorWedge.md) antisymmetrizes a product.
