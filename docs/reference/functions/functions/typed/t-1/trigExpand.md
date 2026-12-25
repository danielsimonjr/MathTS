# trigExpand

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/trig-identities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/trig-identities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
trigExpand(expr: string): string
```

**See Also:** [`expToTrig`](../e-1/expToTrig.md) · [`trigFactor`](trigFactor.md) · [`trigReduce`](trigReduce.md) · [`trigToExp`](trigToExp.md)
<!-- END GENERATED -->

Expand trigonometric and hyperbolic expressions with angle-addition and integer multiple-angle formulas over the parsed AST.

## Details

- `expr` — Expression string.
- The expansion applies to the [`sin`](../../../trigonometry/trig-dispatch/c-s/sin.md), [`cos`](../../../trigonometry/trig-dispatch/c-s/cos.md), [`tan`](../../../trigonometry/trig-dispatch/t/tan.md), and hyperbolic families, at any nesting depth.

## Examples

### Basic Examples

```ts
trigExpand('sin(x + y)'); // => 'sin(x)*cos(y) + cos(x)*sin(y)'
```

## See Also

[`trigReduce`](trigReduce.md) is the product-to-sum direction, [`trigFactor`](trigFactor.md) factors trig atoms.
