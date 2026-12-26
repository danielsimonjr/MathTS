# invBoxcox

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/box-cox-huber.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/box-cox-huber.ts)

**Surfaces:** functions export

**Usage**

```ts
invBoxcox<T extends RealInput>(y: T, lmbda: number): RealResult<T>
```

**See Also:** [`huber`](../h-2/huber.md) · [`invBoxcox1p`](invBoxcox1p.md)
<!-- END GENERATED -->

Inverse Box-Cox transform `(lmbda y + 1)^(1/lmbda)`.

## Details

- Inverts `boxcoxTransform`: `lmbda = 0` returns `exp(y)`. `NaN` where `lmbda y + 1 < 0` (`scipy.special.inv_boxcox`).

## Examples

### Basic Examples

```ts
invBoxcox(1.5, 2); // => 2
```

## See Also

[`boxcoxTransform`](../b/boxcoxTransform.md), [`invBoxcox1p`](invBoxcox1p.md).
