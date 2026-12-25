# ilaplace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/laplace-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/laplace-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
ilaplace(expr: string, s = 's', t = 't'): string
```

**See Also:** [`BilateralLaplaceTransform`](../b/BilateralLaplaceTransform.md) · [`InverseBilateralLaplaceTransform`](InverseBilateralLaplaceTransform.md) · [`InverseLaplaceTransform`](InverseLaplaceTransform.md) · [`LaplaceTransform`](../j-l/LaplaceTransform.md)
<!-- END GENERATED -->

The inverse Laplace transform (MATLAB name).

## Details

- `ilaplace(expr, s?, t?)` inverts the Laplace transform as an expression in `t`.

## Examples

### Basic Examples

```ts
ilaplace('1/(s + 2)', 's', 't'); // => 'exp(-2*t)'
ilaplace('1/s^2', 's', 't'); // => 't'
```

### See Also

`[laplace](../j-l/laplace.md)`, `[LaplaceTransform](../j-l/LaplaceTransform.md)`, `[InverseLaplaceTransform](InverseLaplaceTransform.md)`
