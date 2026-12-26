# createDot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/bridge/matrix-factories/dot.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/bridge/matrix-factories/dot.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createDot(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `dot` typed function (dot product of two vectors).

## Details

- Takes a scope with dependencies `typed`, `addScalar`, `multiplyScalar`, `conj`, and `size`.
- The produced `dot` computes `conj(a1) * b1 + conj(a2) * b2 + ...`; for real vectors this is the usual dot product.
- Dense and sparse vectors are supported; both arguments must be vectors of equal length.

## Examples

### Basic Examples

```ts
const dot = createDot({ typed, addScalar, multiplyScalar, conj, size });
dot([2, 4, 1], [2, 2, 3]); // => 15
```

## See Also

[`multiply`](../../../arithmetic/arith-dispatch/m-s/multiply.md), [`cross`](../../../functions/factories/a-c/cross.md), and [`createCtranspose`](createCtranspose.md).
