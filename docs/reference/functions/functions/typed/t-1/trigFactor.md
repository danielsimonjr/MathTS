# trigFactor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/trig-identities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/trig-identities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
trigFactor(expr: string): string
```

**See Also:** [`expToTrig`](../e-1/expToTrig.md) · [`trigExpand`](trigExpand.md) · [`trigReduce`](trigReduce.md) · [`trigToExp`](trigToExp.md)
<!-- END GENERATED -->

Factor trigonometric and hyperbolic expressions with sum-to-product identities and polynomial factorization over trigonometric atoms (Mathematica `TrigFactor`).

## Details

- `expr` — Expression string.
- An expression with no applicable identity returns unchanged.

## Examples

### Basic Examples

```ts
trigFactor('sin(x) + cos(x)'); // => 'sin(x) + cos(x)'
```

## See Also

[`trigReduce`](trigReduce.md) reduces products, [`trigExpand`](trigExpand.md) expands angles.
