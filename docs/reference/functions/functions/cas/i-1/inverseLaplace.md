# inverseLaplace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
inverseLaplace(expr: string, s: string, t: string): string
```

**See Also:** [`fourierSeries`](../f-2/fourierSeries.md) · [`inverseLaplaceTransform`](inverseLaplaceTransform-2.md) · [`laplace`](../j-l/laplace.md) · [`zTransform`](../t-z/zTransform-2.md)
<!-- END GENERATED -->

The inverse Laplace transform (lowercase name).

## Details

- `inverseLaplace(expr, s, t)` inverts through the lookup table, the exact engine, and a fallback; the result is the time function as text.

## Examples

### Basic Examples

```ts
inverseLaplace('1/(s + 1)', 's', 't'); // => 'exp(-1*t)'
```

## See Also

[`inverseLaplaceTransform`](inverseLaplaceTransform-2.md), [`ilaplace`](ilaplace.md), [`InverseLaplaceTransform`](InverseLaplaceTransform.md)
