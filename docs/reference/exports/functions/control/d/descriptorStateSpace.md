# descriptorStateSpace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/descriptor.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/descriptor.ts)

**Surfaces:** functions export

**Usage**

```ts
descriptorStateSpace(sys: LtiModelInput | DescriptorStateSpaceModel): DescriptorStateSpaceModel
```

**See Also:** [`dss`](dss.md) · [`dss2ss`](dss2ss.md) · [`dssdata`](dssdata.md) · [`kroneckerModelDecomposition`](../i-k/kroneckerModelDecomposition.md)
<!-- END GENERATED -->

Descriptor form of any LTI model, improper transfer functions included.

## Details

- The polynomial part of an improper channel becomes a nilpotent chain with a singular `E`, and a proper model gets `E = I`.
- A descriptor model comes back unchanged.
- The transfer function is preserved, so a pure differentiator keeps a singular `E`.
- [`dss2ss`](dss2ss.md) converts a proper descriptor model back to explicit form.

## Examples

### Basic Examples

```ts
descriptorStateSpace(tf([1, 0], [1])).E; // => [[0,0],[1,0]]
```

## See Also

[`dss`](dss.md), [`dss2ss`](dss2ss.md), [`dssdata`](dssdata.md).
