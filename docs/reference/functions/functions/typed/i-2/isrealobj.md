# isrealobj

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/predicates-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/predicates-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
isrealobj(x: unknown): boolean
```

**See Also:** [`allunique`](../a-1/allunique.md) · [`arrayLength`](../a-2/arrayLength.md) · [`iscolumn`](iscolumn.md) · [`iscomplex`](iscomplex.md) · [`iscomplexobj`](iscomplexobj.md) · [`isempty`](isempty.md) · [`ismatrix`](ismatrix.md) · [`isneginf`](isneginf.md)
<!-- END GENERATED -->

Whether `x` carries no `Complex` object at all (`numpy.isrealobj`).

## Details

- `x` — Scalar or array input; exactly `!iscomplexobj(x)`.

## Examples

### Basic Examples

```ts
isrealobj([new Complex(1, 1)]); // => false
isrealobj([1, 2]); // => true
```

## See Also

[[`iscomplexobj`](iscomplexobj.md)](iscomplexobj.md) is the complement.
