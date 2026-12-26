# ceil

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/rounding-modular.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/rounding-modular.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ceil(args_0: BigNumber): BigNumber
ceil(args_0: Complex): Complex
ceil(args_0: Complex, args_1: BigNumber): Complex
ceil(args_0: Complex, args_1: number): Complex
ceil(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
ceil(args_0: Fraction): Fraction
ceil(args_0: bigint): bigint
ceil(args_0: bigint, args_1: number | BigNumber): bigint
ceil(args_0: number): number
ceil(args_0: number, args_1: number): number
ceil(...args: unknown[]): unknown
```

**See Also:** [`fix`](fix.md) · [`floor`](floor.md) · [`floorDivide`](floorDivide.md) · [`gcd`](gcd.md) · [`lcm`](lcm.md) · [`mod`](../m-s/mod.md) · [`norm`](../m-s/norm.md) · [`round`](../m-s/round.md)
<!-- END GENERATED -->

Round a value toward positive infinity.

## Details

- `ceil(x)` returns the smallest integer greater than or equal to `x`.
- `ceil(x, n)` rounds up to `n` decimal places; a `Unit` can be rounded with a valueless target unit.
- Numbers snap to a nearby integer within the active tolerance before rounding, matching mathjs.
- Arrays and matrices map element-wise.

## Examples

### Basic Examples

```ts
ceil(3.2); // => 4
ceil(-4.2); // => -4
```

### Scope

```ts
ceil([3.2, 3.8, -4.7]); // => [4, 4, -4]
```

### Properties and Relations

```ts
ceil(3.212, 2); // => 3.22
```

## See Also

[`floor`](floor.md), [`fix`](fix.md), [`round`](../m-s/round.md), and [`ceilTo`](../../ufuncs/a-e/ceilTo.md).
