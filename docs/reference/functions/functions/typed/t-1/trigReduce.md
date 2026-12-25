# trigReduce

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/trig-identities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/trig-identities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
trigReduce(expr: string): string
```

**See Also:** [`expToTrig`](../e-1/expToTrig.md) · [`trigExpand`](trigExpand.md) · [`trigFactor`](trigFactor.md) · [`trigToExp`](trigToExp.md)
<!-- END GENERATED -->

Reduce trigonometric and hyperbolic products and integer powers into linear combinations of multiple-angle expressions (Mathematica `TrigReduce`).

## Details

- `expr` — Expression string.
- `2*sin(x)*cos(x)` reduces to the multiple-angle form `sin(2*x)`, and `sin(x)^2` becomes the first-power form `(1 - cos(2*x))/2`.

## Examples

### Basic Examples

```ts
trigReduce('2*sin(x)*cos(x)'); // => 'sin(2*x)'
trigReduce('sin(x)^2'); // => '(1 - cos(2*x))/2'
```

## See Also

[`trigExpand`](trigExpand.md) is the reverse direction, [`trigFactor`](trigFactor.md) factors instead.
