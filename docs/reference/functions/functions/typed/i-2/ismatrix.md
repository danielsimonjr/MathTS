# ismatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/predicates-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/predicates-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
ismatrix(x: unknown): boolean
```

**Aliases:** `isMatlabMatrix`

**See Also:** [`allunique`](../a-1/allunique.md) · [`arrayLength`](../a-2/arrayLength.md) · [`iscolumn`](iscolumn.md) · [`iscomplex`](iscomplex.md) · [`iscomplexobj`](iscomplexobj.md) · [`isempty`](isempty.md) · [`isneginf`](isneginf.md) · [`isposinf`](isposinf.md)
<!-- END GENERATED -->

Whether `x` is 2-D (MATLAB `ndims(x) === 2`); unlike the type guard `isMatrix`, this accepts arrays and scalars.

## Details

- `x` — Scalars, 1-D arrays, `[]`, 2-D arrays, and N-D arrays whose extra axes are singleton give `true`; 3-D+ tensors give `false`.

## Examples

### Basic Examples

```ts
ismatrix([1, 2]); // => true
```

## See Also

[[`isvector`](isvector.md)](isvector.md) and [[`isscalar`](isscalar.md)](isscalar.md).
