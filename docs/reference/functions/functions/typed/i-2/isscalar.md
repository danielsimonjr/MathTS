# isscalar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/predicates-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/predicates-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
isscalar(x: unknown): boolean
```

**See Also:** [`allunique`](../a-1/allunique.md) · [`arrayLength`](../a-2/arrayLength.md) · [`iscolumn`](iscolumn.md) · [`iscomplex`](iscomplex.md) · [`iscomplexobj`](iscomplexobj.md) · [`isempty`](isempty.md) · [`ismatrix`](ismatrix.md) · [`isneginf`](isneginf.md)
<!-- END GENERATED -->

Whether `x` is a scalar in MATLAB `1 × 1` semantics.

## Details

- `x` — Numeric/boolean/bigint/`Complex`/`BigNumber`/`Fraction` scalar, 1-element array, `1×1` matrix, or 1-character string.

## Examples

### Basic Examples

```ts
isscalar(5); // => true
isscalar([5]); // => true
isscalar([1, 2]); // => false
```

## See Also

[[`isvector`](isvector.md)](isvector.md) and [[`ismatrix`](ismatrix.md)](ismatrix.md) test other shapes.
