# expToTrig

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/trig-identities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/trig-identities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
expToTrig(expr: string): string
```

**See Also:** [`trigExpand`](../t-1/trigExpand.md) · [`trigFactor`](../t-1/trigFactor.md) · [`trigReduce`](../t-1/trigReduce.md) · [`trigToExp`](../t-1/trigToExp.md)
<!-- END GENERATED -->

Convert exponential expressions to trigonometric form; an [`exp`](../../../arithmetic/arith-dispatch/a-l/exp.md) call whose argument carries a factor `i` or `-i` becomes a [`cos`](../../../trigonometry/trig-dispatch/c-s/cos.md) plus `i*sin` pair.

## Details

- `expr` — Expression string.
- The other factors of the product give the angle of the result.
- Sums, other operators, method calls, and string or comment text stay as written.

## Examples

### Basic Examples

```ts
expToTrig('exp(i*x)'); // => '(cos(x) + i*sin(x))'
```

## See Also

[`trigToExp`](../t-1/trigToExp.md) is the reverse conversion.
