# createCtranspose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/bridge/matrix-factories/ctranspose.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/bridge/matrix-factories/ctranspose.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createCtranspose(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `ctranspose` typed function (conjugate transpose).

## Details

- Takes a scope with dependencies `typed`, `transpose`, and `conj`.
- The produced `ctranspose` reflects a matrix over its main diagonal and then takes the complex conjugate, equal to `conj(transpose(x))`; for a real matrix it is the transpose.

## Examples

### Basic Examples

```ts
const ctranspose = createCtranspose({ typed, transpose, conj });
ctranspose([
  [1, 2],
  [3, 4],
]); // => [[1, 3], [2, 4]]
```

## See Also

[`createTranspose`](createTranspose.md), [`createDot`](createDot.md), and [`conj`](../../../functions/typed/c-3/conj.md).
