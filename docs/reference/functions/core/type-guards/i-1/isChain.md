# isChain

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/factory-type-guards.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/factory-type-guards.ts)

**Surfaces:** functions export

**Usage**

```ts
isChain(x: unknown): x is Chain
```

**See Also:** [`isAccessorNode`](isAccessorNode.md) · [`isArrayNode`](isArrayNode.md) · [`isAssignmentNode`](isAssignmentNode.md) · [`isBlockNode`](isBlockNode.md) · [`isConditionalNode`](isConditionalNode.md) · [`isConstantNode`](isConstantNode.md) · [`isFunctionAssignmentNode`](isFunctionAssignmentNode.md) · [`isFunctionNode`](isFunctionNode.md)
<!-- END GENERATED -->

Test whether a value is a method-chain wrapper.

## Details

- Requires `isChain === true` on the constructor prototype of the value. An instance flag on a plain object is not enough, because fake instances bypass the real class and are rejected on purpose.
- Returns `false` for non-objects and for `null` without throwing.
- Chain wrappers are produced by `chain(...)` in the factory substrate, not at the top level.

## Examples

### Basic Examples

```ts
isChain(5); // => false
```

### Scope

```ts
isChain({ isChain: true }); // => false
```

## See Also

[`isResultSet`](../i-2/isResultSet.md), [`isHelp`](isHelp.md), and [`isNode`](isNode.md).
