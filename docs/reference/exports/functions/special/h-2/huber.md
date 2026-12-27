# huber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/box-cox-huber.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/box-cox-huber.ts)

**Surfaces:** functions export

**Usage**

```ts
huber<T extends RealInput>(delta: number, r: T): RealResult<T>
```

**See Also:** [`invBoxcox`](../i-1/invBoxcox.md) · [`invBoxcox1p`](../i-1/invBoxcox1p.md)
<!-- END GENERATED -->

Huber function: quadratic for `|r| <= delta`, linear above.

## Details

- `r^2/2` for `|r| <= delta`, `delta (|r| - delta/2)` above, and `Infinity` for a negative `delta` (`scipy.special.huber`). `huberLoss` builds a loss descriptor for the scalar optimisers from this kernel.

## Examples

### Basic Examples

```ts
huber(1, 2); // => 1.5
```

## See Also

[`pseudoHuber`](../p/pseudoHuber.md).
