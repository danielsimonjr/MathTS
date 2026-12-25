# allunique

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/predicates-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/predicates-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
allunique(a: ArrayOpsInput, mode?: UniqueMode): boolean
```

**See Also:** [`arrayLength`](../a-2/arrayLength.md) · [`iscolumn`](../i-2/iscolumn.md) · [`iscomplex`](../i-2/iscomplex.md) · [`iscomplexobj`](../i-2/iscomplexobj.md) · [`isempty`](../i-2/isempty.md) · [`ismatrix`](../i-2/ismatrix.md) · [`isneginf`](../i-2/isneginf.md) · [`isposinf`](../i-2/isposinf.md)
<!-- END GENERATED -->

Whether every element is distinct.

## Details

- `a` — Array input; each `NaN` counts as distinct from every other `NaN`.

## Examples

### Basic Examples

```ts
allunique([1, 2, 3]); // => true
allunique([1, 2, 2]); // => false
```

## See Also

[[`numunique`](../n-2/numunique.md)](../n-2/numunique.md) counts distinct values.
