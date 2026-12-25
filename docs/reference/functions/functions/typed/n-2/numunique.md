# numunique

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/predicates-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/predicates-shape.ts)

**Surfaces:** functions export

**Usage**

```ts
numunique(a: ArrayOpsInput, mode?: UniqueMode): number
```

**See Also:** [`allunique`](../a-1/allunique.md) · [`arrayLength`](../a-2/arrayLength.md) · [`iscolumn`](../i-2/iscolumn.md) · [`iscomplex`](../i-2/iscomplex.md) · [`iscomplexobj`](../i-2/iscomplexobj.md) · [`isempty`](../i-2/isempty.md) · [`ismatrix`](../i-2/ismatrix.md) · [`isneginf`](../i-2/isneginf.md)
<!-- END GENERATED -->

Number of distinct elements; each `NaN` instance counts separately.

## Details

- `a` — Array input; `rows` mode counts unique rows.

## Examples

### Basic Examples

```ts
numunique([1, 2, 3]); // => 3
numunique([1, 2, 2]); // => 2
```

## See Also

[[`allunique`](../a-1/allunique.md)](../a-1/allunique.md) is the boolean form.
