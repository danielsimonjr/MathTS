# foxHReduce

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/formula/special-reduce.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/formula/special-reduce.ts)

**Surfaces:** functions export

**Usage**

```ts
foxHReduce(expr: string, variable?: string): FoxHForm
```

**See Also:** [`meijerGReduce`](../m/meijerGReduce.md)
<!-- END GENERATED -->

An expression as a Fox H function.

## Details

- `foxHReduce(expr, variable)` rewrites the expression as a Fox H function and returns the record `{ prefactor, a, b, argument, orders, text }`; the `text` holds the full `FoxH(...)` form.

## Examples

### Basic Examples

```ts
foxHReduce('besselK(0, x)', 'x').text; // => '1/2*FoxH([[], []], [[[0, 1], [0, 1]], []], x^2/4)'
```

## See Also

[`meijerGReduce`](../m/meijerGReduce.md), [`symbolicIntegral`](../s-3/symbolicIntegral.md), [`MellinTransform`](../m/MellinTransform.md).
