# arrayLength

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/predicates-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/predicates-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
arrayLength(x: ArrayOpsInput): number
```

**Aliases:** `matlabLength`

**See Also:** [`allunique`](../a-1/allunique.md) · [`iscolumn`](../i-2/iscolumn.md) · [`iscomplex`](../i-2/iscomplex.md) · [`iscomplexobj`](../i-2/iscomplexobj.md) · [`isempty`](../i-2/isempty.md) · [`ismatrix`](../i-2/ismatrix.md) · [`isneginf`](../i-2/isneginf.md) · [`isposinf`](../i-2/isposinf.md)
<!-- END GENERATED -->

Number of elements along the first non-singleton dimension (MATLAB `length`).

## Details

- `x` — Array-like input.

## Examples

### Basic Example

```ts
arrayLength([1, 2, 3]); // => 3
```

## See Also

[[`ndims`](../n-1/ndims.md)](../n-1/ndims.md) counts dimensions, [[`isempty`](../i-2/isempty.md)](../i-2/isempty.md) tests emptiness.
