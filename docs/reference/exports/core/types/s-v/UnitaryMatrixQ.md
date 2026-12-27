# UnitaryMatrixQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unitary.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unitary.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
UnitaryMatrixQ(matrix: UnitaryMatrixInput, tolOrOptions?: number | { readonly tolerance?: number; readonly normalized?: boolean; }): boolean
```

**See Also:** [`UnitaryMatrix`](UnitaryMatrix.md)
<!-- END GENERATED -->

Test whether a matrix is unitary or real orthogonal within a tolerance.

## Details

- The predicate checks `A^dagger A == I` elementwise within the tolerance (Wolfram `UnitaryMatrixQ`), with `tolerance` default `1e-10` given as a number or as `{ tolerance, normalized }`.
- With `normalized: false`, columns must be orthogonal but may have any length, matching Wolfram's `Normalized -> False` (the diagonal of `A^dagger A` is not checked).
- Real inputs test orthogonality; a zero-size, non-square, or non-finite matrix returns `false`.
- A non-2-D matrix shape or a tolerance below `0` or `NaN` throws.

## Examples

### Basic Examples

```ts
UnitaryMatrixQ(UnitaryMatrix(3)); // => true
UnitaryMatrixQ([
  [1, 0],
  [0, 2],
]); // => false
```

### Scope

```ts
UnitaryMatrixQ(UnitaryMatrix(2, { real: true })); // => true
UnitaryMatrixQ(
  [
    [1, 0],
    [0, 2],
  ],
  { normalized: false }
); // => true
```

## See Also

[`UnitaryMatrix`](UnitaryMatrix.md), [`isUnit`](../../factory-substrate/c-r/isUnit.md), and [`toSI`](toSI.md).
