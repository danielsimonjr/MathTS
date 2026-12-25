# tensorSymbol

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/tensor-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/tensor-algebra.ts)

**Surfaces:** package root

**Usage**

```ts
tensorSymbol(name: string, dims: ReadonlyArray<number>, symmetry?: TensorSymmetrySpec): TensorSymbolExpr
```

**See Also:** [`arrayDepth`](../a-s/arrayDepth.md) · [`arrayReduce`](../a-s/arrayReduce.md) · [`evaluateTensorExpr`](../a-s/evaluateTensorExpr.md) · [`hodgeDual`](../a-s/hodgeDual.md) · [`inner`](../a-s/inner.md) · [`leviCivitaTensor`](../a-s/leviCivitaTensor.md) · [`tensorAdd`](tensorAdd.md) · [`tensorContract`](tensorContract.md)
<!-- END GENERATED -->

Build a named symbolic tensor atom with declared dimensions.

## Details

- `tensor.tensorSymbol(name, dims, symmetry?)` returns a `{ kind: 'symbol', name, dims }` atom for the symbolic algebra (`tensorAdd`, `tensorScale`, `tensorProduct`, `tensorTranspose`, `tensorContract`, `tensorExpand`, `tensorReduce`, `evaluateTensorExpr`).
- Optional `symmetry` attaches a declared slot symmetry (a descriptor from `symmetric`/`antisymmetric`/`hermitian`/`antihermitian`/`zeroSymmetric`, a raw generator, or a composite list), which `tensorReduce` uses to prove identities.
- The name must be a non-empty string, `dims` must hold non-negative integers, and an incompatible symmetry throws at build time.

## Examples

### Basic Examples

```ts
const a = tensor.tensorSymbol('A', [2, 2]);
a.kind; // => 'symbol'
a.dims; // => [2, 2]
const anti = tensor.tensorSymbol('A', [2, 2], tensor.antisymmetric([0, 1]));
anti.dims; // => [2, 2]
```

## See Also

[`evaluateTensorExpr`](../a-s/evaluateTensorExpr.md) substitutes concrete tensors, and [`tensorSymmetry`](tensorSymmetry.md) detects the symmetry a concrete tensor carries.
