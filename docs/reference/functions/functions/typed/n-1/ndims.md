# ndims

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/predicates-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/predicates-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
ndims(x: ArrayOpsInput): number
```

**See Also:** [`allunique`](../a-1/allunique.md) · [`arrayLength`](../a-2/arrayLength.md) · [`iscolumn`](../i-2/iscolumn.md) · [`iscomplex`](../i-2/iscomplex.md) · [`iscomplexobj`](../i-2/iscomplexobj.md) · [`isempty`](../i-2/isempty.md) · [`ismatrix`](../i-2/ismatrix.md) · [`isneginf`](../i-2/isneginf.md)
<!-- END GENERATED -->

Number of array dimensions, with trailing singleton axes beyond rank 2 omitted (MATLAB [`ndims`](ndims.md)).

## Details

- `x` — Array-like input.

## Examples

### Basic Examples

```ts
ndims([[1, 2]]); // => 2
```

## See Also

[`arrayLength`](../a-2/arrayLength.md) measures the longest leading axis.
