# isPartitionedMap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/factory-type-guards.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/factory-type-guards.ts)

**Surfaces:** functions export

**Usage**

```ts
isPartitionedMap(object: unknown): object is PartitionedMap
```

**See Also:** [`isAccessorNode`](isAccessorNode.md) · [`isArrayNode`](isArrayNode.md) · [`isAssignmentNode`](isAssignmentNode.md) · [`isBlockNode`](isBlockNode.md) · [`isChain`](isChain.md) · [`isConditionalNode`](isConditionalNode.md) · [`isConstantNode`](isConstantNode.md) · [`isFunctionAssignmentNode`](isFunctionAssignmentNode.md)
<!-- END GENERATED -->

Test whether a value is a `PartitionedMap`: a map-like object with map-like `a` and `b` partitions.

## Details

- Requires the outer value and both partitions to pass `isMap`, so each part must be a real `Map` or carry `set`, `get`, `keys` and `has`.
- A plain object with `a` and `b` keys fails the outer check and returns `false`.
- Partitioned maps hold half their entries in each partition; the guard does not inspect entry counts.

## Examples

### Basic Examples

```ts
const partitioned = Object.assign(new Map(), { a: new Map(), b: new Map() });
isPartitionedMap(partitioned); // => true
```

### Scope

```ts
isPartitionedMap({ a: new Map(), b: new Map() }); // => false
isPartitionedMap(new Map()); // => false
```

## See Also

[`isMap`](isMap.md), [`isObjectWrappingMap`](../../collections/i/isObjectWrappingMap.md), and [`isResultSet`](../i-2/isResultSet.md).
