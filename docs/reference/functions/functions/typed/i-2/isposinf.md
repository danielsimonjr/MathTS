# isposinf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/predicates-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/predicates-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
isposinf(x: ArrayOpsInput): NestedValues<boolean>
```

**See Also:** [`allunique`](../a-1/allunique.md) · [`arrayLength`](../a-2/arrayLength.md) · [`iscolumn`](iscolumn.md) · [`iscomplex`](iscomplex.md) · [`iscomplexobj`](iscomplexobj.md) · [`isempty`](isempty.md) · [`ismatrix`](ismatrix.md) · [`isneginf`](isneginf.md)
<!-- END GENERATED -->

Element-wise test for `+Infinity` (`numpy.isposinf`).

## Details

- `x` — Real numbers, arrays, TypedArrays, matrices, tensors. `Complex` inputs throw `TypeError` (signed infinity is ambiguous).

## Examples

### Basic Examples

```ts
isposinf([Infinity, 1]); // => [true, false]
```

## See Also

[[`isneginf`](isneginf.md)](isneginf.md) tests `-Infinity`, [`nanToNum`](../n-1/nanToNum.md) replaces non-finite values.
