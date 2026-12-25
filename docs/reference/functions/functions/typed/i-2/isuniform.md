# isuniform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/editing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/editing.ts)

**Surfaces:** functions export

**Usage**

```ts
isuniform(v: ArrayManipulationInput): boolean
isuniform(v: ArrayManipulationInput, options: IsUniformOptions & { readonly returnStep: true }): IsUniformResult
isuniform(v: ArrayManipulationInput, options?: IsUniformOptions & { readonly returnStep?: false }): boolean
isuniform(v: ArrayManipulationInput, options?: IsUniformOptions): boolean | IsUniformResult
isuniform(v: ArrayManipulationInput, options?: IsUniformOptions): boolean | IsUniformResult
```

**See Also:** [`appendArray`](../a-1/appendArray.md) · [`deleteArrayElements`](../d-1/deleteArrayElements.md) · [`head`](../h-1/head.md) · [`insertArray`](../i-1/insertArray.md) · [`tail`](../t-1/tail.md)
<!-- END GENERATED -->

Whether a numeric vector is uniformly spaced (MATLAB [`isuniform`](isuniform.md)).

## Details

- `v` — 1-D vector, or a row or column matrix; fewer than 2 elements, `NaN`, or infinite values give `false`.
- `options` — `{ returnStep: true }` returns `{ isUniform, step }`, with [`step`](../../control/s-1/step.md) `NaN` when non-uniform.

## Examples

### Basic Examples

```ts
isuniform([1, 2, 3]); // => true
```

## See Also

[[`differences`](../d-1/differences.md)](../d-1/differences.md) computes the gaps directly.
