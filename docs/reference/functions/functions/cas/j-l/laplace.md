# laplace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
laplace(expr: string, t: string, s: string): string
```

**See Also:** [`fourierSeries`](../f-2/fourierSeries.md) · [`inverseLaplace`](../i-1/inverseLaplace.md) · [`inverseLaplaceTransform`](../i-1/inverseLaplaceTransform-2.md) · [`zTransform`](../t-z/zTransform-2.md)
<!-- END GENERATED -->

The Laplace transform (MATLAB name).

## Details

- `laplace(expr, t, s)` transforms through the lookup table with the exact engine behind it.

## Examples

### Basic Examples

```ts
laplace('1', 't', 's'); // => '1/s'
laplace('t^2', 't', 's'); // => '2/s^3'
```

### See Also

`[LaplaceTransform](LaplaceTransform.md)`, `[ilaplace](../i-1/ilaplace.md)`, `[symbolicFourier](../s-3/symbolicFourier.md)`
