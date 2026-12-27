# pow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/power-root.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/power-root.ts)

**Surfaces:** functions export · expression scope

**Optional dispatch:** WASM (matrix multiplication). Availability depends on the input and runtime policy.

**Usage**

```ts
pow(args_0: BigNumber, args_1: BigNumber): BigNumber | Complex
pow(args_0: BigNumber, args_1: number): BigNumber | Complex
pow(args_0: Complex, args_1: Complex): Complex
pow(args_0: Complex, args_1: number): Complex
pow(args_0: Fraction, args_1: Fraction): number | Fraction
pow(args_0: Fraction, args_1: number): number | Fraction
pow(args_0: bigint, args_1: bigint): bigint
pow(args_0: bigint, args_1: number): number | Complex
pow(args_0: number, args_1: bigint): number | Complex
pow(args_0: number, args_1: number): number | Complex
pow(...args: unknown[]): unknown
```

**See Also:** [`cbrt`](../a-l/cbrt.md) · [`cube`](../a-l/cube.md) · [`nthRoot`](nthRoot.md) · [`sqrt`](sqrt.md) · [`square`](square.md)
<!-- END GENERATED -->

Raise a value to a power.

## Details

- `pow(x, y)` returns `x^y` for scalars; a negative base with a non-integer exponent promotes to `Complex` unless `predictable` is enabled.
- `bigint` with a `bigint` returns a `bigint`; a negative `bigint` exponent throws `RangeError`.
- A square matrix with an integer exponent uses binary exponentiation; a negative exponent uses the inverse.
- Fractional matrix powers require `matrixPower`.

## Examples

### Basic Examples

```ts
pow(2, 3); // => 8
pow(2, -1); // => 0.5
```

### Scope

```ts
pow(
  [
    [1, 2],
    [4, 3],
  ],
  2
); // => [[9, 8], [16, 17]]
```

### Properties and Relations

```ts
pow(4, 0.5); // => 2
```

## See Also

[`sqrt`](sqrt.md), [`nthRoot`](nthRoot.md), [`multiply`](multiply.md), and [`matrixPower`](../../../functions/typed/m-1/matrixPower.md).
