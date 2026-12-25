# dss2ss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/descriptor.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/descriptor.ts)

**Surfaces:** functions export

**Usage**

```ts
dss2ss(sys: DescriptorStateSpaceModel): StateSpaceModel
```

**See Also:** [`descriptorStateSpace`](descriptorStateSpace.md) · [`dss`](dss.md) · [`dssdata`](dssdata.md) · [`kroneckerModelDecomposition`](../i-k/kroneckerModelDecomposition.md)
<!-- END GENERATED -->

Convert a descriptor model to an explicit state-space model.

## Details

- A singular `E` is removed through the Weierstrass form, so the nondynamic states move into the feedthrough.
- An improper model has no explicit form, so the call throws `RangeError`.
- A value that is not a descriptor model throws `TypeError`.
- A dynamic state that `E` drops entirely ends up in `D`.

## Examples

### Basic Examples

```ts
dss2ss(
  dss(
    [
      [-1, 0],
      [0, 1],
    ],
    [[1], [1]],
    [[1, 1]],
    [[0]],
    [
      [1, 0],
      [0, 0],
    ]
  )
).D; // => [[-1]]
```

## See Also

[`dss`](dss.md), [`descriptorStateSpace`](descriptorStateSpace.md), [`ss`](../s-1/ss.md).
