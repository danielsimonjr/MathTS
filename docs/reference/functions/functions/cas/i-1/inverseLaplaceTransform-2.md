# inverseLaplaceTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
inverseLaplaceTransform(expr: string | MathNode, sVar: string = 's', tVar: string = 't'): string
```

**See Also:** [`fourierSeries`](../f-2/fourierSeries.md) · [`inverseLaplace`](inverseLaplace.md) · [`laplace`](../j-l/laplace.md) · [`zTransform`](../t-z/zTransform-2.md)
<!-- END GENERATED -->

The inverse Laplace transform of a node or text.

## Details

- `inverseLaplaceTransform(expr, s?, t?)` reads a MathNode or text, matches the lookup patterns, and falls back to the exact engine when the poles are too close to separate; without a form, it throws.

## Examples

### Basic Examples

```ts
inverseLaplaceTransform('1/(s^2 + 1)', 's', 't'); // => 'sin(1 * t)'
```

### See Also

`[inverseLaplace](inverseLaplace.md)`, `[ilaplace](ilaplace.md)`, `[LaplaceTransform](../j-l/LaplaceTransform.md)`
