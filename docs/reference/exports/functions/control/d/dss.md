# dss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/descriptor.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/descriptor.ts)

**Surfaces:** functions export

**Usage**

```ts
dss(A: ControlMatrixInput, B: ControlMatrixInput, C: ControlMatrixInput, D: ControlMatrixInput | null, E: ControlMatrixInput, dtOrOpts?: DtOrOptions): DescriptorStateSpaceModel
```

**See Also:** [`descriptorStateSpace`](descriptorStateSpace.md) · [`dss2ss`](dss2ss.md) · [`dssdata`](dssdata.md) · [`kroneckerModelDecomposition`](../i-k/kroneckerModelDecomposition.md)
<!-- END GENERATED -->

Create a descriptor state-space model `E x' = A x + B u`, `y = C x + D u`.

## Details

- Takes `(A, B, C, D, E, dt)`, where `E` may be singular and `D` may be `null` for a zero matrix.
- The poles solve the generalized eigenvalue problem of the pencil `s E - A`, so a singular `E` shifts them.
- The last argument is the sample time or a model options record.
- [`dssdata`](dssdata.md) reads the matrices back.

## Examples

### Basic Examples

```ts
dss([[-5]], [[3]], [[1]], [[0]], [[2]]).poles(); // => [{"re":-2.5,"im":0}]
```

## See Also

[`descriptorStateSpace`](descriptorStateSpace.md), [`dssdata`](dssdata.md), [`dss2ss`](dss2ss.md).
