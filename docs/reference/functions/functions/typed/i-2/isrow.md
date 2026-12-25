# isrow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/predicates-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/predicates-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
isrow(x: unknown): boolean
```

**See Also:** [`allunique`](../a-1/allunique.md) · [`arrayLength`](../a-2/arrayLength.md) · [`iscolumn`](iscolumn.md) · [`iscomplex`](iscomplex.md) · [`iscomplexobj`](iscomplexobj.md) · [`isempty`](isempty.md) · [`ismatrix`](ismatrix.md) · [`isneginf`](isneginf.md)
<!-- END GENERATED -->

Whether `x` is a row vector (MATLAB size `1 × n`).

## Details

- `x` — Scalars (`1 × 1`), non-empty 1-D arrays, `[[1, 2, 3]]` rows, and `1 × 0` empty rows give `true`.

## Examples

### Basic Examples

```ts
isrow([1, 2, 3]); // => true
isrow([[1], [2]]); // => false
```

## See Also

[[`iscolumn`](iscolumn.md)](iscolumn.md) and [[`isvector`](isvector.md)](isvector.md).
