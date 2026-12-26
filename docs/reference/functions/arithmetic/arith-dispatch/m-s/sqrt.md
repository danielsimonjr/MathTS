# sqrt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/power-root.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/power-root.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
sqrt(a: UnitInstance): UnitInstance
sqrt(a: bigint): number | Complex
sqrt(a: number): number | Complex
sqrt(a: Complex): Complex
sqrt(a: BigNumber): BigNumber | Complex
sqrt(a: Fraction): number | Complex
sqrt(a: Dual): Dual
sqrt(a: NumberTypedArray): Float64Array
sqrt(a: number[]): (number | Complex)[]
sqrt(a: number[][]): (number | Complex)[][]
sqrt(a: readonly ElementwiseLeaf[]): unknown[]
sqrt(a: DenseMatrix): DenseMatrix | (number | Complex)[][]
sqrt(a: SparseMatrix): SparseMatrix | (number | Complex)[][]
```

**See Also:** [`cbrt`](../a-l/cbrt.md) · [`cube`](../a-l/cube.md) · [`nthRoot`](nthRoot.md) · [`pow`](pow.md) · [`square`](square.md)
<!-- END GENERATED -->

Square root with complex promotion for negative real inputs.

## Details

- `sqrt(x)` returns `Math.sqrt(x)` for non-negative numbers and `NaN` for `NaN`.
- A negative real returns the principal `Complex` square root unless `predictable` is enabled.
- `Fraction` inputs use the number path; `BigNumber`, `Complex`, `Dual`, and `Unit` have dedicated rows.

## Examples

### Basic Examples

```ts
sqrt(25); // => 5
```

### Scope

```ts
sqrt([4, 9]); // => [2, 3]
```

### Properties and Relations

```ts
sqrt(-4).im; // => 2
```

## See Also

[`square`](square.md), [`cbrt`](../a-l/cbrt.md), [`nthRoot`](nthRoot.md), and [`pow`](pow.md).
