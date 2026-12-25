# iscomplex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/predicates-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/predicates-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
iscomplex(x: ArrayOpsInput): NestedValues<boolean>
```

**See Also:** [`allunique`](../a-1/allunique.md) · [`arrayLength`](../a-2/arrayLength.md) · [`iscolumn`](iscolumn.md) · [`iscomplexobj`](iscomplexobj.md) · [`isempty`](isempty.md) · [`ismatrix`](ismatrix.md) · [`isneginf`](isneginf.md) · [`isposinf`](isposinf.md)
<!-- END GENERATED -->

Element-wise test for a non-zero imaginary part (`numpy.iscomplex`); the type guard `isComplex` only tests the type.

## Details

- `z` — Complex-capable input; a `Complex` with imaginary part `0` gives `false`.

## Examples

### Basic Examples

```ts
iscomplex([new Complex(1, 1), 4]); // => [true, false]
```

## See Also

[[`isreal`](isreal.md)](isreal.md) is the complement, [[`iscomplexobj`](iscomplexobj.md)](iscomplexobj.md) ignores the imaginary part.
