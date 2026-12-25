# isneginf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/predicates-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/predicates-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
isneginf(x: ArrayOpsInput): NestedValues<boolean>
```

**See Also:** [`allunique`](../a-1/allunique.md) · [`arrayLength`](../a-2/arrayLength.md) · [`iscolumn`](iscolumn.md) · [`iscomplex`](iscomplex.md) · [`iscomplexobj`](iscomplexobj.md) · [`isempty`](isempty.md) · [`ismatrix`](ismatrix.md) · [`isposinf`](isposinf.md)
<!-- END GENERATED -->

Element-wise test for `-Infinity` (`numpy.isneginf`).

## Details

- `x` — Real inputs; `Complex` inputs throw `TypeError`.

## Examples

### Basic Examples

```ts
isneginf([-Infinity, 1]); // => [true, false]
```

## See Also

[[`isposinf`](isposinf.md)](isposinf.md) tests `+Infinity`.
