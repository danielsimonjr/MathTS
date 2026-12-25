# functionExpand

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/utilities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/utilities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
functionExpand(expr: string): string
```

**See Also:** [`combine`](../c-3/combine.md) · [`complexExpand`](../c-3/complexExpand.md) · [`element`](../e-1/element.md) · [`eliminate`](../e-1/eliminate.md) · [`fullSimplify`](fullSimplify.md) · [`normalForm`](../n-1/normalForm.md) · [`powerExpand`](../p-3/powerExpand.md) · [`reduce`](../r-1/reduce.md)
<!-- END GENERATED -->

Expand elementary and special function expressions into simpler component functions (Mathematica `FunctionExpand`).

## Details

- `expr` — Expression string.
- Rewrites include `exp(a + b) -> exp(a)*exp(b)`, `tan(x) -> sin(x)/cos(x)`, `sinc(x) -> sin(x)/x`, `log2(x) -> log(x)/log(2)`, and `beta(a, b) -> gamma(a)*gamma(b)/gamma(a + b)`.
- Calls that have no expansion rule pass through unchanged.

## Examples

### Basic Examples

```ts
functionExpand('gamma(x+1)'); // => 'x*gamma(x)'
functionExpand('sinc(x)'); // => 'sin(x)/x'
functionExpand('log2(x)'); // => 'log(x)/log(2)'
```

## See Also

[`powerExpand`](../p-3/powerExpand.md) handles powers, and [`complexExpand`](../c-3/complexExpand.md) splits into parts.
