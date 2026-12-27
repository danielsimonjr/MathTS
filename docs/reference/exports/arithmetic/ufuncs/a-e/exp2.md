# exp2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/exp-power-real.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/exp-power-real.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
exp2(args_0: BigNumber): BigNumber
exp2(args_0: Complex): Complex
exp2(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
exp2(args_0: number): number
exp2(...args: unknown[]): unknown
```

**See Also:** [`absArg`](absArg.md) · [`angle`](angle.md) · [`fabs`](../f-n/fabs.md) · [`floatPower`](../f-n/floatPower.md) · [`hypotElementwise`](../f-n/hypotElementwise.md) · [`i0`](../f-n/i0.md) · [`ln0`](../f-n/ln0.md) · [`logaddexp`](../f-n/logaddexp.md)
<!-- END GENERATED -->

Compute `2^x` element-wise for real, complex, and dual inputs.

## Details

- `exp2(x)` evaluates `2^x` for a scalar, a `Float64Array`, an `Array`, or a `Matrix`.
- A `Complex` argument returns `exp(x * ln(2))`; a `Dual` argument propagates the derivative `2^x ln(2) * x'`.
- `BigNumber` inputs return the power at the configured precision; a `Fraction` input uses the number path.

## Examples

### Basic Examples

```ts
exp2(3); // => 8
exp2(-1); // => 0.5
```

### Scope

```ts
exp2([0, 1, 2]); // => [1, 2, 4]
```

### Properties and Relations

```ts
exp2(10) === 2 ** 10; // => true
```

## See Also

[`exp`](../../arith-dispatch/a-l/exp.md), [`log2`](../../arith-dispatch/a-l/log2.md), [`pow`](../../arith-dispatch/m-s/pow.md), and [`logaddexp2`](../f-n/logaddexp2.md) for the logarithm of a sum of base-2 powers.
