# isvector

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/predicates-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/predicates-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
isvector(x: unknown): boolean
```

**See Also:** [`allunique`](../a-1/allunique.md) · [`arrayLength`](../a-2/arrayLength.md) · [`iscolumn`](iscolumn.md) · [`iscomplex`](iscomplex.md) · [`iscomplexobj`](iscomplexobj.md) · [`isempty`](isempty.md) · [`ismatrix`](ismatrix.md) · [`isneginf`](isneginf.md)
<!-- END GENERATED -->

Whether `x` is a vector (MATLAB `1 × n` or `m × 1`).

## Details

- `x` — Array-like input.

## Examples

### Basic Examples

```ts
isvector([1, 2]); // => true
```

## See Also

[[`ismatrix`](ismatrix.md)](ismatrix.md) accepts any rank with trailing singleton axes.
