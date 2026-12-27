# nthRoot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/power-root.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/power-root.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
nthRoot(args_0: BigNumber): BigNumber
nthRoot(args_0: BigNumber, args_1: BigNumber): BigNumber
nthRoot(args_0: BigNumber, args_1: number): BigNumber
nthRoot(args_0: Complex, args_1: number): Complex
nthRoot(args_0: number): number
nthRoot(args_0: number, args_1: number): number
nthRoot(...args: unknown[]): unknown
```

**See Also:** [`cbrt`](../a-l/cbrt.md) · [`cube`](../a-l/cube.md) · [`pow`](pow.md) · [`sqrt`](sqrt.md) · [`square`](square.md)
<!-- END GENERATED -->

Principal n-th root of a value.

## Details

- `nthRoot(a, root)` returns the principal root; `nthRoot(a)` defaults to the square root.
- Negative bases with an odd integer root return a real negative root.
- `Complex` is not supported; use `nthRoots` for complex roots.
- `BigNumber`, arrays, and matrices are supported; collections map element-wise.

## Examples

### Basic Examples

```ts
nthRoot(64, 3); // => 3.9999999999999996
nthRoot(9); // => 3
```

### Scope

```ts
nthRoot([8, 27], 3); // => [2, 3]
```

### Properties and Relations

```ts
nthRoot(16, 4); // => 2
```

## See Also

[`sqrt`](sqrt.md), [`cbrt`](../a-l/cbrt.md), [`nthRoots`](../../../functions/factories/m-r/nthRoots.md), and [`pow`](pow.md).
