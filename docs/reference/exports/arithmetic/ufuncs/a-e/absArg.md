# absArg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/exp-power-real.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/exp-power-real.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
absArg(args_0: BigNumber): [number, number]
absArg(args_0: Complex): [number, number]
absArg(args_0: Fraction): [number, number]
absArg(args_0: bigint): [number, number]
absArg(args_0: number): [number, number]
absArg(...args: unknown[]): unknown
```

**See Also:** [`angle`](angle.md) · [`exp2`](exp2.md) · [`fabs`](../f-n/fabs.md) · [`floatPower`](../f-n/floatPower.md) · [`hypotElementwise`](../f-n/hypotElementwise.md) · [`i0`](../f-n/i0.md) · [`ln0`](../f-n/ln0.md) · [`logaddexp`](../f-n/logaddexp.md)
<!-- END GENERATED -->

Return `[|z|, arg(z)]`, the modulus and principal argument of a real or complex value.

## Details

- `absArg(z)` returns a two-element tuple `[modulus, argument]`.
- For a real number, the argument is `0` for non-negative values and `pi` for negative values.
- For a `Complex`, the argument is the principal `arg(z)` in `(-pi, pi]`.

## Examples

### Basic Examples

```ts
absArg(-3); // => [3, 3.141592653589793]
absArg(new Complex(0, 2)); // => [2, 1.5707963267948966]
```

### Scope

```ts
absArg([1, -1]); // => [[1, 0], [1, 3.141592653589793]]
```

### Properties and Relations

```ts
absArg(new Complex(3, 4))[0]; // => 5
```

## See Also

[`abs`](../../arith-dispatch/a-l/abs.md), [`angle`](angle.md), and [`arg`](../../../functions/typed/a-1/arg.md).
