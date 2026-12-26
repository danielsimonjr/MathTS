# sign

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/multiply-divide-unary.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/multiply-divide-unary.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
sign(args_0: BigNumber): BigNumber
sign(args_0: Complex): Complex
sign(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
sign(args_0: Fraction): Fraction
sign(args_0: bigint): bigint
sign(args_0: number): number
sign(...args: unknown[]): unknown
```

**See Also:** [`abs`](../a-l/abs.md) · [`divide`](../a-l/divide.md) · [`multiply`](multiply.md) · [`unaryMinus`](../t-v/unaryMinus.md) · [`unaryPlus`](../t-v/unaryPlus.md)
<!-- END GENERATED -->

Sign of a real value, or the unit-modulus direction of a complex value.

## Details

- `sign(x)` returns `1`, `-1`, or `0` for real numeric types.
- For `Complex`, `sign(z) = z / |z|`; `sign(0) = 0`.
- `Unit` inputs return the sign of the value; arrays and matrices map element-wise.

## Examples

### Basic Examples

```ts
sign(-4.2); // => -1
sign(0); // => 0
sign(3); // => 1
```

### Scope

```ts
sign([-1, 0, 2]); // => [-1, 0, 1]
```

### Properties and Relations

```ts
const z = sign(new Complex(3, 4));
[z.re, z.im]; // => [0.6, 0.8]
```

## See Also

[`abs`](../a-l/abs.md), [`realSign`](../../ufuncs/p-s/realSign.md), and [`unitize`](../../ufuncs/t-v/unitize.md).
