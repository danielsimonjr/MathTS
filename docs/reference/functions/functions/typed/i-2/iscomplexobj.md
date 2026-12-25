# iscomplexobj

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/predicates-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/predicates-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
iscomplexobj(x: unknown): boolean
```

**See Also:** [`allunique`](../a-1/allunique.md) · [`arrayLength`](../a-2/arrayLength.md) · [`iscolumn`](iscolumn.md) · [`iscomplex`](iscomplex.md) · [`isempty`](isempty.md) · [`ismatrix`](ismatrix.md) · [`isneginf`](isneginf.md) · [`isposinf`](isposinf.md)
<!-- END GENERATED -->

Whether `x` is complex-typed or contains any `Complex` object, whatever its imaginary part (`numpy.iscomplexobj`).

## Details

- The element-wise [`iscomplex`](iscomplex.md) demands a non-zero imaginary part; this object test does not.

## Examples

### Basic Examples

```ts
iscomplexobj([new Complex(1, 0)]); // => true
iscomplexobj([1, 2]); // => false
```

## See Also

[[`isrealobj`](isrealobj.md)](isrealobj.md) is the complement.
