# iscolumn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/predicates-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/predicates-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
iscolumn(x: unknown): boolean
```

**See Also:** [`allunique`](../a-1/allunique.md) · [`arrayLength`](../a-2/arrayLength.md) · [`iscomplex`](iscomplex.md) · [`iscomplexobj`](iscomplexobj.md) · [`isempty`](isempty.md) · [`ismatrix`](ismatrix.md) · [`isneginf`](isneginf.md) · [`isposinf`](isposinf.md)
<!-- END GENERATED -->

Whether `x` is a column vector (MATLAB size `m × 1`).

## Details

- `x` — Scalars, 1-element arrays, and 2-D column matrices give `true`; multi-column rows give `false`.

## Examples

### Basic Examples

```ts
iscolumn([[1], [2]]); // => true
```

## See Also

[[`isrow`](isrow.md)](isrow.md) and [[`isvector`](isvector.md)](isvector.md).
