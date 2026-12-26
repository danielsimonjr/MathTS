# atan2xy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/atan2xy.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/atan2xy.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
atan2xy(...args: unknown[]): unknown
```

<!-- END GENERATED -->

Angle of the point `(x, y)` in `(-pi, pi]`, with the abscissa first.

## Details

- `atan2xy(x, y)` equals `atan2(y, x)`, matching Mathcad `atan2(x, y)` and Wolfram `ArcTan[x, y]`.
- Accepts the argument types of `atan2` (number, BigNumber, arrays and matrices with broadcasting).
- At the origin `atan2xy(0, 0)` is `0`, where Wolfram gives `Indeterminate`.

## Examples

### Basic Examples

```ts
atan2xy(1, 2); // => 1.1071487177940904
atan2xy(0, 0); // => 0
```

### Properties and Relations

```ts
atan2xy(1, 2) === atan2(2, 1); // => true
```

## See Also

[`atan2`](atan2.md) for the conventional `(y, x)` argument order.
