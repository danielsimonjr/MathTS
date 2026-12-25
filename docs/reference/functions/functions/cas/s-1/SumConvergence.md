# SumConvergence

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-asymptotics/sum-convergence.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-asymptotics/sum-convergence.ts)

**Surfaces:** functions export

**Usage**

```ts
SumConvergence(expr: string, n: string): ConvergenceCondition
```

<!-- END GENERATED -->

Whether a series converges, with a condition on parameters.

## Details

- `SumConvergence(expr, n)` returns `true`, `false`, or a condition on a parameter, from the growth of the terms: the ratio of factorials and powers first, then the power of `n`, then the power of `log(n)`.
- An alternating or periodic factor only needs terms that tend to 0; a singular term at a finite index does not count.
- Throws NoClosedFormError when the growth of the terms is unknown.

## Examples

### Basic Examples

```ts
SumConvergence('1/n^2', 'n'); // => true
SumConvergence('x^n', 'n'); // => 'abs(x) < 1'
SumConvergence('1/n^s', 'n'); // => 's > 1'
```

## See Also

[`AsymptoticSum`](../a-1/AsymptoticSum.md), [`NSum`](../n-o/NSum.md), [`AsymptoticEquivalent`](../a-1/AsymptoticEquivalent.md).
