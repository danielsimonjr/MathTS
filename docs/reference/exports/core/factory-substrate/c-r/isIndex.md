# isIndex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/factory-substrate/predicates/factory-guards.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/factory-substrate/predicates/factory-guards.ts)

**Surfaces:** functions export

**Usage**

```ts
isIndex(x: unknown): x is Index
```

**See Also:** [`isBigNumber`](isBigNumber.md) · [`isRange`](isRange.md) · [`isUnit`](isUnit.md)
<!-- END GENERATED -->

Test whether a value is an `Index`.

## Details

- True when `isIndex === true` on the constructor prototype of the value, so a plain object with the flag returns `false`.
- An `Index` holds the dimensions of each axis and the optional source size; it is produced by the indexing path of the evaluator, not by public constructor.

## Examples

### Basic Examples

```ts
isIndex(new Range(1, 5)); // => false
isIndex({}); // => false
```

### Scope

```ts
isIndex(null); // => false
isIndex(true); // => false
```

## See Also

[`isRange`](isRange.md), [`isMatrix`](../../../functions/matrix-functions/i-t/isMatrix.md), and [`isIndexNode`](../../type-guards/i-1/isIndexNode.md).
