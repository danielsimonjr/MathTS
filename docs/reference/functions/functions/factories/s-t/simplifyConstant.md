# simplifyConstant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-11.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-11.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
simplifyConstant(expr: unknown, options?: { context?: Record<string, Record<string, boolean>>; exactFractions?: boolean; fractionsLimit?: number; onRetainedRadical?: () => void; }): MathNode
```

**See Also:** [`fft`](../d-h/fft.md) · [`leafCount`](../i-l/leafCount.md) · [`resolve`](../m-r/resolve.md) · [`splitUnit`](splitUnit.md) · [`substitute`](substitute.md)
<!-- END GENERATED -->

Evaluate the constant sub-expressions of an expression tree.

## Details

- `simplifyConstant(expr)` walks the parsed tree and replaces every operator node whose arguments are all constants with its evaluated value; symbols stay in place.
- Text parses first, and an already-parsed `Node` passes through. The pass is the constant-folding stage that [`simplify`](simplify.md) composes.

## Examples

### Basic Examples

```ts
simplifyConstant('x + 2*3').toString(); // => "x + 6"
```

## See Also

[`simplify`](simplify.md) folds the same constants inside the full rule set, and [`simplifyCore`](simplifyCore.md) removes the identity elements.
