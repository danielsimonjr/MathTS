# kroneckerModelDecomposition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/descriptor.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/descriptor.ts)

**Surfaces:** functions export

**Usage**

```ts
kroneckerModelDecomposition(sys: LtiModelInput | DescriptorStateSpaceModel): KroneckerModelDecompositionResult
```

**See Also:** [`descriptorStateSpace`](../d/descriptorStateSpace.md) · [`dss`](../d/dss.md) · [`dss2ss`](../d/dss2ss.md) · [`dssdata`](../d/dssdata.md)
<!-- END GENERATED -->

Kronecker decomposition of a descriptor model into slow and fast subsystems.

## Details

- Finds `P` and `T` with `P E T = diag(I, N)` and `P A T = diag(As, I)`, where `N` is nilpotent.
- Returns `{ P, T, sys, slowStates }`, where `slowStates` counts the finite dynamics.
- The pencil `s E - A` must be regular, or the decomposition is undefined.
- A pure differentiator has no slow state, so `slowStates` is `0`.

## Examples

### Basic Examples

```ts
kroneckerModelDecomposition(descriptorStateSpace(tf([1, 0], [1]))).slowStates; // => 0
```

## See Also

[`descriptorStateSpace`](../d/descriptorStateSpace.md), [`dss`](../d/dss.md), [`dss2ss`](../d/dss2ss.md).
