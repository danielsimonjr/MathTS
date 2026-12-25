# rewrite

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/rewrite.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/rewrite.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rewrite(expr: string, target: RewriteTarget | string): string
```

<!-- END GENERATED -->

Symbolic rewrite of a string expression in terms of a target function family.

## Details

- `expr` — Expression string.
- `target` — Target family: [`sqrt`](../../../arithmetic/arith-dispatch/m-s/sqrt.md), [`sin`](../../../trigonometry/trig-dispatch/c-s/sin.md), [`cos`](../../../trigonometry/trig-dispatch/c-s/cos.md), [`tan`](../../../trigonometry/trig-dispatch/t/tan.md), [`cot`](../../../trigonometry/trig-dispatch/c-s/cot.md), [`exp`](../../../arithmetic/arith-dispatch/a-l/exp.md), `sincos`, [`sinh`](../../../arithmetic/arith-dispatch/m-s/sinh.md), [`cosh`](../../../arithmetic/arith-dispatch/a-l/cosh.md), [`tanh`](../../../arithmetic/arith-dispatch/t-v/tanh.md), `sinhcosh`, [`asin`](../../../trigonometry/trig-dispatch/a/asin.md), [`acos`](../../../trigonometry/trig-dispatch/a/acos.md), [`atan`](../../../trigonometry/trig-dispatch/a/atan.md), `log`, `ln`, `gamma`, `factorial`, [`sign`](../../../arithmetic/arith-dispatch/m-s/sign.md), [`abs`](../../../arithmetic/arith-dispatch/a-l/abs.md), [`heaviside`](../../../arithmetic/ufuncs/f-n/heaviside.md), `erf`, [`asinh`](../../../trigonometry/trig-dispatch/a/asinh.md), [`atanh`](../../../trigonometry/trig-dispatch/a/atanh.md).
- The result is a string expression; an unsupported target throws a `RangeError` that lists the choices.

## Examples

### Basic Examples

```ts
rewrite('x^(1/2)', 'sqrt'); // => 'sqrt(x)'
rewrite('cos(x)', 'sin'); // => 'sin(x + pi/2)'
```

## See Also

[`trigReduce`](../t-1/trigReduce.md) and [`expToTrig`](../e-1/expToTrig.md) are the trigonometric special cases of the same engine.
