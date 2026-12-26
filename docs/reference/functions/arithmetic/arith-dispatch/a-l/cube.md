# cube

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/power-root.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/power-root.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cube(args_0: BigNumber): BigNumber
cube(args_0: Complex): Complex
cube(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
cube(args_0: Fraction): Fraction
cube(args_0: bigint): bigint
cube(args_0: number): number
cube(...args: unknown[]): unknown
```

**See Also:** [`cbrt`](cbrt.md) · [`nthRoot`](../m-s/nthRoot.md) · [`pow`](../m-s/pow.md) · [`sqrt`](../m-s/sqrt.md) · [`square`](../m-s/square.md)
<!-- END GENERATED -->

Cube a scalar or collection element.

## Details

- `cube(x)` returns `x * x * x` for numbers, `bigint`, `Complex`, `Fraction`, `BigNumber`, `Dual`, and `Unit` inputs.
- It is scalar or element-wise, not a matrix power.
- Arrays and matrices map element-wise.

## Examples

### Basic Examples

```ts
cube(2); // => 8
```

### Scope

```ts
cube([-1, 2]); // => [-1, 8]
```

### Properties and Relations

```ts
cube(3n); // => 27n
```

## See Also

[`square`](../m-s/square.md), [`cbrt`](cbrt.md), [`pow`](../m-s/pow.md), and [`multiply`](../m-s/multiply.md).
