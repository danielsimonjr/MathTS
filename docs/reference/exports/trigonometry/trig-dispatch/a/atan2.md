# atan2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trigonometry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trigonometry.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
atan2(args_0: BigNumber, args_1: BigNumber): BigNumber
atan2(args_0: number, args_1: number): number
atan2(...args: unknown[]): number | BigNumber
```

**See Also:** [`acos`](acos.md) · [`acosh`](acosh.md) · [`acot`](acot.md) · [`acsc`](acsc.md) · [`asec`](asec.md) · [`asin`](asin.md) · [`asinh`](asinh.md) · [`atan`](atan.md)
<!-- END GENERATED -->

Two-argument arc tangent `atan2(y, x)` in radians.

## Details

- For number inputs, the angle ranges from `-π` to `π`, including both endpoints. On the negative x-axis the sign of zero in `y` selects the endpoint.
- `BigNumber` arguments use `y.atan2(x)` at the configured precision.
- Arrays and matrices are supported with scalar broadcasting.

## Examples

### Basic Examples

```ts
atan2(1, 1); // => 0.7853981633974483
atan2(0, -1); // => 3.141592653589793
atan2(-0, -1); // => -3.141592653589793
```

### Properties and Relations

```ts
atan2(1, 0) === Math.PI / 2; // => true
```

## See Also

[`atan`](atan.md), [`atan2xy`](atan2xy.md) for the reversed argument order, and the degree-based variant [`atan2d`](atan2d.md).
