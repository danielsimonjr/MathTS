# zTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
zTransform(expr: string, n: string, z: string): string
```

**See Also:** [`fourierSeries`](../f-2/fourierSeries.md) · [`inverseLaplace`](../i-1/inverseLaplace.md) · [`inverseLaplaceTransform`](../i-1/inverseLaplaceTransform-2.md) · [`laplace`](../j-l/laplace.md)
<!-- END GENERATED -->

The one-sided z-transform (table name).

## Details

- `zTransform(expr, n, z)` transforms the fixed forms of the table (geometric bases, polynomial times base, sines and cosines of a multiple of the index) and falls back to the `ztrans` engine.

## Examples

### Basic Examples

```ts
zTransform('n^2', 'n', 'z'); // => 'z*(z + 1)/(z - 1)^3'
```

### See Also

`[ztrans](ztrans.md)`, `[ZTransform](ZTransform.md)`, `[InverseZTransform](../i-1/InverseZTransform.md)`
