# it2j0y0

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-struve-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-struve-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
it2j0y0(x: number): [number, number]
```

**See Also:** [`it2i0k0`](it2i0k0.md) · [`it2struve0`](it2struve0.md) · [`itairy`](itairy.md) · [`iti0k0`](iti0k0.md) · [`itj0y0`](itj0y0.md) · [`itmodstruve0`](../i-2/itmodstruve0.md) · [`itstruve0`](../i-2/itstruve0.md)
<!-- END GENERATED -->

Integrals related to the Bessel functions of order 0.

## Details

- Returns `[\u222b_0^x (1 - J_0(t))/t dt, \u222b_x^\u221e Y_0(t)/t dt]`, the SciPy `it2j0y0(x)` pair. The first integral converges at 0 precisely because of the subtracted `1`.
- `x = 0` gives `[0, -Infinity]` for the lower limit at the pole of `Y_0(t)/t`. `x < 0` gives `NaN` in the second slot and negates nothing: `(1 - J_0)/t` is even in `t`.
- The second value uses the same complex tail as `itj0y0`, divided by an extra `t`.

## Examples

### Basic Examples

```ts
it2j0y0(1)[0]; // => 0.12116524699506871
it2j0y0(1)[1]; // => 0.3952729016992933
```

### Possible Issues

```ts
it2j0y0(0)[1]; // => -Infinity
```

## See Also

[`itj0y0`](itj0y0.md), [`it2i0k0`](it2i0k0.md).
