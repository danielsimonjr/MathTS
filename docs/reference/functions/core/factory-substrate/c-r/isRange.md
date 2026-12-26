# isRange

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/factory-substrate/predicates/factory-guards.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/factory-substrate/predicates/factory-guards.ts)

**Surfaces:** functions export

**Usage**

```ts
isRange(x: unknown): x is Range & RangeInterface
```

**See Also:** [`isBigNumber`](isBigNumber.md) · [`isIndex`](isIndex.md) · [`isUnit`](isUnit.md)
<!-- END GENERATED -->

Test whether a value is a `Range`.

## Details

- True when `isRange === true` on the constructor prototype of the value, so a plain object with a `start`, `end` and `step` is not enough.
- The instance must also satisfy the range interface (start, end, step access) that the matrix indexing path consumes.
- Returns `false` for non-objects and for `null` without throwing.

## Examples

### Basic Examples

```ts
isRange(new Range(1, 5)); // => true
isRange([1, 5]); // => false
```

### Scope

```ts
isRange({ start: 1, end: 5, step: 1 }); // => false
isRange(null); // => false
```

## See Also

[`isIndex`](isIndex.md), [`isMatrix`](../../../functions/matrix-functions/i-t/isMatrix.md), and [`isRangeNode`](../../type-guards/i-2/isRangeNode.md).
