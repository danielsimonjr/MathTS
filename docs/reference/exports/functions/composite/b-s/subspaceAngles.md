# subspaceAngles

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/composite/linalg-extra2.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/composite/linalg-extra2.ts)

**Surfaces:** functions export

**Usage**

```ts
subspaceAngles(AInput: NativeMatrixInput<number[][]>, BInput: NativeMatrixInput<number[][]>): number[]
```

**See Also:** [`choleskyDowndate`](choleskyDowndate.md) · [`choleskyUpdate`](choleskyUpdate.md) · [`fractionalMatrixPower`](fractionalMatrixPower.md) · [`signm`](signm.md)
<!-- END GENERATED -->

Principal angles between the column spaces of two matrices, in radians, descending.

## Details

- Each argument lists column vectors stacked vertically; the columns of each span a subspace.
- Angles are sorted descending (largest first), matching `scipy.linalg.subspace_angles`.

## Examples

### Basic Examples

```ts
subspaceAngles([[1], [0]], [[1], [0]]); // => [0]
```

### Scope

```ts
subspaceAngles([[1], [0]], [[0], [1]]); // => [1.5707963267948966]
```

## See Also

[`signm`](signm.md), [`singularValues`](../../typed/s-2/singularValues.md), and [`fractionalMatrixPower`](fractionalMatrixPower.md).
