# heaviside

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/bits-and-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/bits-and-predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
heaviside(args_0: BigNumber): BigNumber
heaviside(args_0: BigNumber, args_1: BigNumber): BigNumber
heaviside(args_0: Float64Array<ArrayBufferLike>): unknown
heaviside(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
heaviside(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
heaviside(args_0: Fraction): Fraction
heaviside(args_0: Fraction, args_1: Fraction): Fraction
heaviside(args_0: number): number
heaviside(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
heaviside(args_0: number, args_1: number): number
heaviside(...args: unknown[]): unknown
```

**See Also:** [`bitget`](../a-e/bitget.md) · [`bitset`](../a-e/bitset.md) · [`bitwiseCount`](../a-e/bitwiseCount.md) · [`boole`](../a-e/boole.md) · [`cantorStaircase`](../a-e/cantorStaircase.md) · [`functionInjective`](functionInjective.md) · [`functionSign`](functionSign.md) · [`numericalOrder`](numericalOrder.md)
<!-- END GENERATED -->

Heaviside step function with a configurable value at zero.

## Details

- `heaviside(x1)` returns `0` for negative inputs, `1` for positive inputs, and `0.5` at zero.
- `heaviside(x1, x2)` uses `x2` at `x1 === 0`.
- A `NaN` input returns `NaN`; collections broadcast element-wise.

## Examples

### Basic Examples

```ts
heaviside(-1); // => 0
heaviside(0); // => 0.5
heaviside(1); // => 1
```

### Scope

```ts
heaviside([-1, 0, 1], 0.5); // => [0, 0.5, 1]
```

### Properties and Relations

```ts
heaviside(new Fraction(-1), new Fraction(1, 2)).toString(); // => '0'
```

## See Also

[`unitize`](../t-v/unitize.md), [`boole`](../a-e/boole.md), and [`sign`](../../arith-dispatch/m-s/sign.md).
