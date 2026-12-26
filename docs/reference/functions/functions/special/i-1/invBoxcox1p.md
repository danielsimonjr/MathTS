# invBoxcox1p

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/box-cox-huber.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/box-cox-huber.ts)

**Surfaces:** functions export

**Usage**

```ts
invBoxcox1p<T extends RealInput>(y: T, lmbda: number): RealResult<T>
```

**See Also:** [`huber`](../h-2/huber.md) · [`invBoxcox`](invBoxcox.md)
<!-- END GENERATED -->

Inverse of the Box-Cox transform of `1 + x`.

## Details

- Inverts `boxcox1p`: returns `x = (1 + lmbda y)^(1/lmbda) - 1`, with `y` at `lmbda = 0`; `NaN` where `1 + lmbda y < 0` (`scipy.special.inv_boxcox1p`). A small `x` keeps its relative precision.

## Examples

### Basic Examples

```ts
invBoxcox1p(1.5, 2); // => 1
```

## See Also

[`boxcox1p`](../b/boxcox1p.md), [`invBoxcox`](invBoxcox.md).
