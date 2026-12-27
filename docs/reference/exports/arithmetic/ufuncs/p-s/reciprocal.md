# reciprocal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/exp-power-real.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/exp-power-real.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
reciprocal(args_0: BigNumber): BigNumber
reciprocal(args_0: Complex): Complex
reciprocal(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
reciprocal(args_0: Fraction): Fraction
reciprocal(args_0: number): number
reciprocal(...args: unknown[]): unknown
```

**See Also:** [`absArg`](../a-e/absArg.md) · [`angle`](../a-e/angle.md) · [`exp2`](../a-e/exp2.md) · [`fabs`](../f-n/fabs.md) · [`floatPower`](../f-n/floatPower.md) · [`hypotElementwise`](../f-n/hypotElementwise.md) · [`i0`](../f-n/i0.md) · [`ln0`](../f-n/ln0.md)
<!-- END GENERATED -->

Return the element-wise multiplicative inverse `1 / x`.

## Details

- `reciprocal(x)` returns `1 / x` for numbers and uses the inverse operation for `Complex`, `Fraction`, and `BigNumber` inputs.
- The `Dual` derivative is `-x' / x^2`.
- `Float64Array`, nested `Array`, and `Matrix` inputs map the reciprocal over their elements.

## Examples

### Basic Examples

```ts
reciprocal(4); // => 0.25
```

### Scope

```ts
reciprocal([2, 4]); // => [0.5, 0.25]
```

### Properties and Relations

```ts
reciprocal(8) * 8; // => 1
```

## See Also

[`divide`](../../arith-dispatch/a-l/divide.md), [`pow`](../../arith-dispatch/m-s/pow.md), and [`inv`](../../../functions/factories/i-l/inv.md).
