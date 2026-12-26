# ln0

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/exp-power-real.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/exp-power-real.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ln0(args_0: BigNumber): BigNumber
ln0(args_0: Complex): Complex
ln0(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
ln0(args_0: Fraction): number
ln0(args_0: number): number
ln0(...args: unknown[]): unknown
```

**See Also:** [`absArg`](../a-e/absArg.md) · [`angle`](../a-e/angle.md) · [`exp2`](../a-e/exp2.md) · [`fabs`](fabs.md) · [`floatPower`](floatPower.md) · [`hypotElementwise`](hypotElementwise.md) · [`i0`](i0.md) · [`logaddexp`](logaddexp.md)
<!-- END GENERATED -->

Natural logarithm that returns `0` at `x = 0` instead of `-Infinity`.

## Details

- `ln0(x)` returns `0` when `x === 0`; otherwise it returns `ln(x)`.
- A `BigNumber` zero returns a `BigNumber` zero, and a `Complex` zero returns the complex zero.
- Collections map `ln0` element-wise.

## Examples

### Basic Examples

```ts
ln0(0); // => 0
ln0(Math.E); // => 1
```

### Scope

```ts
ln0([0, 1]); // => [0, 0]
```

### Properties and Relations

```ts
ln0(Math.exp(2)); // => 2
```

## See Also

[`log`](<../../../matrix/(root)/d-l/log.md>), [`reallog`](../p-s/reallog.md), and [`log1p`](../../arith-dispatch/a-l/log1p.md).
