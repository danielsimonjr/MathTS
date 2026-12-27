# rint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/division-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/division-rounding.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rint(args_0: BigNumber): BigNumber
rint(args_0: Complex): Complex
rint(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
rint(args_0: Fraction): Fraction
rint(args_0: bigint): bigint
rint(args_0: number): number
rint(...args: unknown[]): unknown
```

**See Also:** [`around`](../a-e/around.md) · [`ceilTo`](../a-e/ceilTo.md) · [`divmod`](../a-e/divmod.md) · [`floorTo`](../f-n/floorTo.md) · [`fmod`](../f-n/fmod.md) · [`fractionalPart`](../f-n/fractionalPart.md) · [`idivide`](../f-n/idivide.md) · [`integerPart`](../f-n/integerPart.md)
<!-- END GENERATED -->

Round to the nearest integer with ties to even.

## Details

- `rint(x)` rounds half to even, matching IEEE-754 and NumPy `rint`.
- `-0` is preserved for values in `[-0.5, -0]`.
- `BigNumber` and `Fraction` inputs use exact half-even rounding; collections map element-wise.

## Examples

### Basic Examples

```ts
rint([0.5, 1.5, 2.5, 3.5]); // => [0, 2, 2, 4]
```

### Scope

```ts
rint([-1.5, -2.5]); // => [-2, -2]
```

### Properties and Relations

```ts
rint(new BigNumber('2.5')).toString(); // => '2'
```

## See Also

[`around`](../a-e/around.md), [`round`](../../arith-dispatch/m-s/round.md), [`floor`](../../arith-dispatch/a-l/floor.md), and [`ceil`](../../arith-dispatch/a-l/ceil.md).
