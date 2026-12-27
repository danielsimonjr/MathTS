# dssdata

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/descriptor.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/descriptor.ts)

**Surfaces:** functions export

**Usage**

```ts
dssdata(sys: LtiModelInput | DescriptorStateSpaceModel): DssData
```

**See Also:** [`descriptorStateSpace`](descriptorStateSpace.md) · [`dss`](dss.md) · [`dss2ss`](dss2ss.md) · [`kroneckerModelDecomposition`](../i-k/kroneckerModelDecomposition.md)
<!-- END GENERATED -->

Extract the descriptor matrices of a model.

## Details

- Returns `{ A, B, C, D, E, Ts }` as fresh arrays.
- An explicit model reports `E` as the identity, because it is written as a descriptor model first.
- `Ts` is `0` for a continuous-time model.
- [`ssdata`](../s-1/ssdata.md) returns the same matrices without `E`.

## Examples

### Basic Examples

```ts
dssdata(ss([[-1]], [[1]], [[1]], [[0]])).E; // => [[1]]
```

## See Also

[`dss`](dss.md), [`ssdata`](../s-1/ssdata.md), [`dss2ss`](dss2ss.md).
