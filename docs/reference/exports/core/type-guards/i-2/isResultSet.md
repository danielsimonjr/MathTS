# isResultSet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/factory-type-guards.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/factory-type-guards.ts)

**Surfaces:** functions export

**Usage**

```ts
isResultSet(x: unknown): x is ResultSet
```

**See Also:** [`isAccessorNode`](../i-1/isAccessorNode.md) · [`isArrayNode`](../i-1/isArrayNode.md) · [`isAssignmentNode`](../i-1/isAssignmentNode.md) · [`isBlockNode`](../i-1/isBlockNode.md) · [`isChain`](../i-1/isChain.md) · [`isConditionalNode`](../i-1/isConditionalNode.md) · [`isConstantNode`](../i-1/isConstantNode.md) · [`isFunctionAssignmentNode`](../i-1/isFunctionAssignmentNode.md)
<!-- END GENERATED -->

Test whether a value is a result set.

## Details

- Requires `isResultSet === true` on the constructor prototype of the value. An instance flag on a plain object is not enough, because fake instances bypass the real class and are rejected on purpose.
- Returns `false` for non-objects and for `null` without throwing.
- Result sets are produced when the evaluator returns more than one value (`a = 1; b`).

## Examples

### Basic Examples

```ts
isResultSet([1, 2]); // => false
```

### Scope

```ts
isResultSet({ isResultSet: true }); // => false
```

## See Also

[`isBlockNode`](../i-1/isBlockNode.md), [`isHelp`](../i-1/isHelp.md), and [`isChain`](../i-1/isChain.md).
