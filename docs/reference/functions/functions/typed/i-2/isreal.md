# isreal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/predicates-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/predicates-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
isreal(x: ArrayOpsInput): NestedValues<boolean>
```

**See Also:** [`allunique`](../a-1/allunique.md) · [`arrayLength`](../a-2/arrayLength.md) · [`iscolumn`](iscolumn.md) · [`iscomplex`](iscomplex.md) · [`iscomplexobj`](iscomplexobj.md) · [`isempty`](isempty.md) · [`ismatrix`](ismatrix.md) · [`isneginf`](isneginf.md)
<!-- END GENERATED -->

Element-wise test for zero imaginary part (`numpy.isreal`).

## Details

- `z` — Complex-capable input; `Complex(re, 0)` gives `true`.

## Examples

### Basic Examples

```ts
isreal([new Complex(1, 0), 4]); // => [true, true]
```

## See Also

[[`iscomplex`](iscomplex.md)](iscomplex.md) is the element-wise complement.
