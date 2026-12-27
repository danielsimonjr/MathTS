# radian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/stable-scalars.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/stable-scalars.ts)

**Surfaces:** functions export

**Usage**

```ts
radian(d: number, m = 0, s = 0): number
```

**See Also:** [`logExpit`](../l/logExpit.md) · [`multigammaln`](../m-2/multigammaln.md) · [`ndtriExp`](../n-o/ndtriExp.md) · [`powm1`](../p/powm1.md) · [`pseudoHuber`](../p/pseudoHuber.md) · [`relEntr`](relEntr.md) · [`rgamma`](rgamma.md)
<!-- END GENERATED -->

Convert degrees, arcminutes and arcseconds to radians.

## Details

- Computes `(d + m/60 + s/3600) * PI / 180`; the minutes and seconds default to 0 (`scipy.special.radian`).

## Examples

### Basic Examples

```ts
radian(180, 0, 0); // => 3.141592653589793
radian(1, 2, 3); // => 0.018049613347708025
```

### Applications

Convert a right angle in degrees and a half degree in arcminutes.

```ts
radian(90); // => 1.5707963267948966
radian(0, 30); // => 0.008726646259971648
```

## See Also

[`formatDMS`](../../support/c-w/formatDMS.md) formats an angle in degrees, minutes and seconds.
