# simplifyScalar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-14.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-14.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
simplifyScalar(node: ScalarNode, options?: SimplifyOptions): ScalarNode
```

**See Also:** [`eigs`](../d-h/eigs.md) · [`lusolve`](../i-l/lusolve.md) · [`nodeToScalar`](../m-r/nodeToScalar.md) · [`scalarToNode`](scalarToNode.md) · [`scalarToTex`](scalarToTex.md) · [`simplify`](simplify.md)
<!-- END GENERATED -->

Symbolically simplify a scalar tree without a string round trip.

## Details

- `simplifyScalar(node)` takes a [`ScalarNode`](../m-r/nodeToScalar.md) of the scalar subset (`symbol`, `number`, `op`, `call`, `from`), folds the non-associative operators left, and sends the tree through `simplify`; the result converts back to a scalar tree.
- An optional options object passes through to `simplify` as its third argument, and a simplification that leaves the scalar subset throws `ScalarBuildError`.

## Examples

### Basic Examples

The nested-division rule `a / (b / c) = a·c / b`, printed through the node bridge:

```ts
const t = scalar.op('/', [
  scalar.symbol('a'),
  scalar.op('/', [scalar.symbol('b'), scalar.symbol('c')]),
]);
scalarToNode(simplifyScalar(t)).toString(); // => "a * c / b"
```

## See Also

[`simplify`](simplify.md) is the general tree simplifier under this one, and [`scalarToNode`](scalarToNode.md) prints the scalar result.
