# createFormConnectionMutation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-extensions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-extensions.ts)

**Surfaces:** functions export

**Usage**

```ts
createFormConnectionMutation(weight = 0.1, options?: { readonly maxSharedNodes?: number }): FormConnectionMutation
```

**See Also:** [`createBreakConnectionMutation`](createBreakConnectionMutation.md) · [`extendOperators`](extendOperators.md) · [`extractExtraMappings`](extractExtraMappings.md)
<!-- END GENERATED -->

Validated descriptor for the graph `form-connection` mutation.

## Details

- Returns a frozen `{ kind: 'form-connection', weight, maxSharedNodes? }` record for the graph-expression mutation pipeline: the mutation connects two nodes of an evolved graph that share input columns.
- `weight` (default `0.1`) is the relative selection weight — a finite number `>= 0`; anything else throws.
- `options.maxSharedNodes` (integer `>= 1`) caps how many columns two connected nodes may share; a non-integer or a value below `1` throws `RangeError`; omitted, no cap is recorded.
- The descriptor is metadata only; the graph `ExpressionSpec` turns it into the working mutation.

## Examples

### Basic Examples

```ts
createFormConnectionMutation().kind; // => 'form-connection'
createFormConnectionMutation(0.5, { maxSharedNodes: 4 }).maxSharedNodes; // => 4
```

### Possible Issues

```ts
let rejected = false;
try {
  createFormConnectionMutation(1, { maxSharedNodes: 0 });
} catch (e) {
  rejected = e instanceof RangeError;
}
rejected; // => true
```

## See Also

[`createBreakConnectionMutation`](createBreakConnectionMutation.md) removes a connection, and [`extendOperators`](extendOperators.md) covers the operator surface.
