# realIfClose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/exp-power-real.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/exp-power-real.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
realIfClose(args_0: Complex): number | Complex
realIfClose(args_0: Complex, args_1: number): number | Complex
realIfClose(args_0: number): number
realIfClose(args_0: number, args_1: number): number
realIfClose(...args: unknown[]): unknown
```

**See Also:** [`absArg`](../a-e/absArg.md) · [`angle`](../a-e/angle.md) · [`exp2`](../a-e/exp2.md) · [`fabs`](../f-n/fabs.md) · [`floatPower`](../f-n/floatPower.md) · [`hypotElementwise`](../f-n/hypotElementwise.md) · [`i0`](../f-n/i0.md) · [`ln0`](../f-n/ln0.md)
<!-- END GENERATED -->

Return the real part when all imaginary parts are close to zero.

## Details

- `realIfClose(a)` uses a default tolerance of `100 * Number.EPSILON`.
- A `Complex` whose imaginary part is strictly below the tolerance returns its real part; otherwise the value is unchanged.
- A tolerance greater than `1` is multiplied by `Number.EPSILON`; a tolerance of at most `1` is used directly.

## Examples

### Basic Examples

```ts
realIfClose(new Complex(1, 1e-14)); // => 1
```

### Scope

```ts
realIfClose([new Complex(2, 1e-14), new Complex(3, 0)]); // => [2, 3]
```

### Properties and Relations

```ts
realIfClose(new Complex(1, 0.1)).im; // => 0.1
```

## See Also

[`realAbs`](realAbs.md), [`complex`](../../../functions/factories/a-c/complex.md), and [`abs`](../../arith-dispatch/a-l/abs.md).
