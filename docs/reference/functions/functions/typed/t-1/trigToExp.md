# trigToExp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/trig-identities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/trig-identities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
trigToExp(expr: string): string
```

**See Also:** [`expToTrig`](../e-1/expToTrig.md) · [`trigExpand`](trigExpand.md) · [`trigFactor`](trigFactor.md) · [`trigReduce`](trigReduce.md)
<!-- END GENERATED -->

Convert [`sin`](../../../trigonometry/trig-dispatch/c-s/sin.md), [`cos`](../../../trigonometry/trig-dispatch/c-s/cos.md), and [`tan`](../../../trigonometry/trig-dispatch/t/tan.md) calls to exponential form with Euler's formula, innermost argument outward.

## Details

- `expr` — Expression string.
- Each result is parenthesised so the output has the same value as the input at every operator precedence.
- Other functions (such as [`asin`](../../../trigonometry/trig-dispatch/a/asin.md) or [`sinh`](../../../arithmetic/arith-dispatch/m-s/sinh.md)) pass through unchanged, and a call that is the right side of an implicit product after a name or an index stays as written.

## Examples

### Basic Examples

```ts
trigToExp('sin(x)'); // => '((exp(i*x) - exp(-i*x))/(2*i))'
```

## See Also

[`expToTrig`](../e-1/expToTrig.md) is the reverse conversion, [`trigExpand`](trigExpand.md) expands angles.
