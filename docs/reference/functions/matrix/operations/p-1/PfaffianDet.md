# PfaffianDet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/exact-forms/pfaffian-ldl.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/exact-forms/pfaffian-ldl.ts)

**Surfaces:** functions export

**Usage**

```ts
PfaffianDet(A: readonly (readonly number[])[]): number
PfaffianDet(A: ExactMatrixInput): ExactMatrixEntry
```

**See Also:** [`LDLDecomposition`](../j-l/LDLDecomposition.md)
<!-- END GENERATED -->

Pfaffian of an antisymmetric matrix.

## Details

- `PfaffianDet(A)` returns the Pfaffian of a square antisymmetric matrix: the square root (conventionally) of the determinant, computed exactly for integer/rational inputs and in floats otherwise; the input must be antisymmetric or the call throws.
- A `Complex`-entry input returns a `Complex` value.

## Options

- None.

## Examples

### Basic Examples

```ts
PfaffianDet([
  [0, 2],
  [-2, 0],
]); // => 2
```

## See Also

[`LDLDecomposition`](../j-l/LDLDecomposition.md) factors symmetric matrices in the same exact-arithmetic family.
