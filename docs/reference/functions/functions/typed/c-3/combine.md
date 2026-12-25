# combine

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/utilities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/utilities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
combine(expr: string, target: CombineTarget | readonly CombineTarget[], options?: CombineOptions): string
combine(a: string, b: string): string
combine(a: string, b: string | CombineTarget | readonly CombineTarget[], options?: CombineOptions): string
```

**See Also:** [`complexExpand`](complexExpand.md) · [`element`](../e-1/element.md) · [`eliminate`](../e-1/eliminate.md) · [`fullSimplify`](../f-2/fullSimplify.md) · [`functionExpand`](../f-2/functionExpand.md) · [`normalForm`](../n-1/normalForm.md) · [`powerExpand`](../p-3/powerExpand.md) · [`reduce`](../r-1/reduce.md)
<!-- END GENERATED -->

Combine terms of a target function family into a single call (`log(x) + log(y)` becomes `log(x*y)`), as MATLAB combine does.

## Details

- `expr` — Expression string.
- `target` — Target family: `'log'`, `'ln'`, `'exp'`, `'power'`, `'sincos'`, `'sinhcosh'`, `'atan'`, `'gamma'`, `'trig'`, `'hyp'`, `'all'`, or an array of targets.
- For backwards compatibility, `combine(a, b)` with two arbitrary expression strings returns their sum as a string.
- `options` — Optional `{ ignoreAnalyticConstraints }` in the MATLAB sense, valid only with a target.

## Examples

### Basic Examples

```ts
combine('log(x) + log(y)', 'log'); // => 'log(x*y)'
combine('2*sin(x)*cos(x)', 'sincos'); // => 'sin(2*x)'
```

## See Also

[[`rewrite`](../r-1/rewrite.md)](../r-1/rewrite.md) converts to a target family, and [`trigReduce`](../t-1/trigReduce.md) is the product-to-sum special case.
