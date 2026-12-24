# createBreakConnectionMutation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-extensions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-extensions.ts)

**Surfaces:** functions export

**Usage**

```ts
createBreakConnectionMutation(weight = 0.1, options?: { readonly cloneSubtree?: boolean }): BreakConnectionMutation
```

**See Also:** [`createFormConnectionMutation`](createFormConnectionMutation.md) · [`extendOperators`](extendOperators.md) · [`extractExtraMappings`](extractExtraMappings.md)
<!-- END GENERATED -->

Validated descriptor for the graph `break-connection` mutation.

## Details

- Returns a frozen `{ kind: 'break-connection', weight, cloneSubtree }` record for the graph-expression mutation pipeline: the mutation disconnects a shared node of an evolved graph.
- `weight` (default `0.1`) is the relative selection weight — a finite number `>= 0`; anything else throws.
- `options.cloneSubtree` (default `true`) keeps the removed subtree on the node that loses the connection, cloning it so the two branches evolve independently; a non-boolean value throws `TypeError`.
- The descriptor is metadata; the graph `ExpressionSpec` turns it into the actual mutation.

## Examples

### Basic Examples

```ts
createBreakConnectionMutation().kind; // => 'break-connection'
createBreakConnectionMutation(0.3).weight; // => 0.3
createBreakConnectionMutation(0.2, { cloneSubtree: false }).cloneSubtree; // => false
```

## See Also

[`createFormConnectionMutation`](createFormConnectionMutation.md) is the counterpart that adds a connection, and [`extendOperators`](extendOperators.md) covers the operator surface.
