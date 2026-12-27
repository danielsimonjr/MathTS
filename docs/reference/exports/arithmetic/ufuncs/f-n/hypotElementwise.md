# hypotElementwise

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/exp-power-real.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/exp-power-real.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
hypotElementwise(args_0: BigNumber, args_1: BigNumber): BigNumber
hypotElementwise(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
hypotElementwise(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
hypotElementwise(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
hypotElementwise(args_0: number, args_1: number): number
hypotElementwise(...args: unknown[]): unknown
```

**See Also:** [`absArg`](../a-e/absArg.md) · [`angle`](../a-e/angle.md) · [`exp2`](../a-e/exp2.md) · [`fabs`](fabs.md) · [`floatPower`](floatPower.md) · [`i0`](i0.md) · [`ln0`](ln0.md) · [`logaddexp`](logaddexp.md)
<!-- END GENERATED -->

Element-wise Euclidean hypotenuse `sqrt(x1^2 + x2^2)` without overflow.

## Details

- `hypotElementwise(x1, x2)` uses a scaled algorithm equivalent to `Math.hypot`.
- The result is distinct from the vector norm `hypot([a, b])`.
- `BigNumber` and collection inputs use the same stable algorithm with broadcasting.

## Examples

### Basic Examples

```ts
hypotElementwise(3, 4); // => 5
```

### Scope

```ts
hypotElementwise([3, 5], [4, 12]); // => [5, 13]
```

### Properties and Relations

```ts
hypotElementwise(1e200, 1e200) / 1e200; // => 1.4142135623730951
```

## See Also

[`hypot`](../../../trigonometry/trig-dispatch/c-s/hypot.md), [`norm`](../../arith-dispatch/m-s/norm.md), and [`sqrt`](../../arith-dispatch/m-s/sqrt.md).
