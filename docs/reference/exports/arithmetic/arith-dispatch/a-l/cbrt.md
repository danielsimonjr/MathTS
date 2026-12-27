# cbrt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/power-root.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/power-root.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cbrt(args_0: BigNumber): BigNumber
cbrt(args_0: Complex): Complex
cbrt(args_0: Complex, args_1: boolean): Complex[] | Complex
cbrt(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
cbrt(args_0: number): number
cbrt(args_0: number, args_1: boolean): Complex[] | Complex
cbrt(...args: unknown[]): unknown
```

**See Also:** [`cube`](cube.md) · [`nthRoot`](../m-s/nthRoot.md) · [`pow`](../m-s/pow.md) · [`sqrt`](../m-s/sqrt.md) · [`square`](../m-s/square.md)
<!-- END GENERATED -->

Principal cube root, with an optional all-roots form.

## Details

- `cbrt(x)` returns the principal cube root for a number or `Complex`; negative real numbers return a real negative root.
- `cbrt(x, true)` returns all three complex cube roots, principal first.
- `BigNumber`, `Dual`, and `Unit` inputs have dedicated rows; a `Fraction` input uses the number path; arrays map element-wise.

## Examples

### Basic Examples

```ts
cbrt(27); // => 3
cbrt(-64); // => -4
```

### Scope

```ts
cbrt([-8, 27]); // => [-2, 3]
```

### Properties and Relations

```ts
const roots = cbrt(8, true);
roots.length; // => 3
```

## See Also

[`cube`](cube.md), [`nthRoot`](../m-s/nthRoot.md), [`sqrt`](../m-s/sqrt.md), and [`pow`](../m-s/pow.md).
