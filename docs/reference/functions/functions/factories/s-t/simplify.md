# simplify

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-14.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-14.ts)

**Surfaces:** functions export

**Usage**

```ts
simplify(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
simplify(...args: unknown[]): unknown
```

**See Also:** [`eigs`](../d-h/eigs.md) · [`lusolve`](../i-l/lusolve.md) · [`nodeToScalar`](../m-r/nodeToScalar.md) · [`scalarToNode`](scalarToNode.md) · [`scalarToTex`](scalarToTex.md) · [`simplifyScalar`](simplifyScalar.md)
<!-- END GENERATED -->

Simplify an expression tree with the general rule set.

## Details

- `simplify(expr)` returns a simplified `Node`: constant folding, polynomial reassociation, and the standard algebraic rules the rule list carries. Text parses first, and an already-parsed `Node` passes through.
- The result is not guaranteed canonical: two equal expressions can simplify to different shapes when the rules apply differently.

## Examples

### Basic Examples

```ts
simplify('x + x').toString(); // => "2 * x"
simplify('2 * 3 * x').toString(); // => "6 * x"
```

## See Also

[`simplifyConstant`](simplifyConstant.md) and [`simplifyCore`](simplifyCore.md) run the two narrower passes this rule set composes, and [`rationalize`](../m-r/rationalize.md) builds the rational form.
