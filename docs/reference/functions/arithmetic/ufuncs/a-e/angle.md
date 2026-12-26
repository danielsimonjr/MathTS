# angle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/exp-power-real.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/exp-power-real.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
angle(args_0: BigNumber): number
angle(args_0: BigNumber, args_1: boolean): number
angle(args_0: Complex): number
angle(args_0: Complex, args_1: boolean): number
angle(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
angle(args_0: Float64Array<ArrayBufferLike>, args_1: boolean): Float64Array<ArrayBufferLike>
angle(args_0: number): number
angle(args_0: number, args_1: boolean): number
angle(args_0: number, args_1: number): number
angle(...args: unknown[]): unknown
```

**See Also:** [`absArg`](absArg.md) · [`exp2`](exp2.md) · [`fabs`](../f-n/fabs.md) · [`floatPower`](../f-n/floatPower.md) · [`hypotElementwise`](../f-n/hypotElementwise.md) · [`i0`](../f-n/i0.md) · [`ln0`](../f-n/ln0.md) · [`logaddexp`](../f-n/logaddexp.md)
<!-- END GENERATED -->

Phase angle of a real or complex value, or the angle of a 2-D point.

## Details

- `angle(z)` returns the phase of a real or complex value in `(-pi, pi]`.
- `angle(z, true)` returns the phase in `(-180, 180]` degrees.
- `angle(x, y)` returns the counter-clockwise angle from the positive x-axis to `(x, y)` in `[0, 2*pi)`.
- An options object `{ deg: true }` selects degrees, and collections map element-wise.

## Examples

### Basic Examples

```ts
angle(-1); // => 3.141592653589793
angle(-1, true); // => 180
```

### Scope

```ts
angle(1, 1); // => 0.7853981633974483
```

### Properties and Relations

```ts
angle([1, -1]); // => [0, 3.141592653589793]
```

## See Also

[`absArg`](absArg.md), [`arg`](../../../functions/typed/a-1/arg.md), and [`atan2`](../../../trigonometry/trig-dispatch/a/atan2.md).
