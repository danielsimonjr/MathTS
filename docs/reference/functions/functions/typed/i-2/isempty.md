# isempty

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/predicates-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/predicates-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
isempty(x: ArrayOpsInput): boolean
```

**See Also:** [`allunique`](../a-1/allunique.md) · [`arrayLength`](../a-2/arrayLength.md) · [`iscolumn`](iscolumn.md) · [`iscomplex`](iscomplex.md) · [`iscomplexobj`](iscomplexobj.md) · [`ismatrix`](ismatrix.md) · [`isneginf`](isneginf.md) · [`isposinf`](isposinf.md)
<!-- END GENERATED -->

Whether the array has zero elements (MATLAB [`isempty`](isempty.md)).

## Details

- `x` — Array-like input.

## Examples

### Basic Examples

```ts
isempty([]); // => true
isempty([1]); // => false
```

## See Also

[`arrayLength`](../a-2/arrayLength.md) is 0 exactly when this is `true`.
