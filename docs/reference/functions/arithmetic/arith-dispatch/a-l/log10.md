# log10

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/exp-log.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/exp-log.ts)

**Surfaces:** functions export · expression scope

**Optional dispatch:** WASM (`array_log10_ptr`). Availability depends on the input and runtime policy.

**Usage**

```ts
log10(a: number): number | Complex
log10(a: Complex): Complex
log10(a: BigNumber): BigNumber | Complex
log10(a: UnitInstance): number | Complex | BigNumber
log10(a: NumberTypedArray): Float64Array
log10(a: number[]): (number | Complex)[]
log10(a: number[][]): (number | Complex)[][]
log10(a: readonly ElementwiseLeaf[]): unknown[]
log10(a: DenseMatrix): DenseMatrix | (number | Complex)[][]
log10(a: SparseMatrix): SparseMatrix | (number | Complex)[][]
log10(a: Fraction): number | Complex
```

**See Also:** [`exp`](exp.md) · [`expm1`](expm1.md) · [`log1p`](log1p.md) · [`log2`](log2.md)
<!-- END GENERATED -->

Base-10 logarithm.

## Details

- `log10(x)` returns `log10(x)` for non-negative numbers and `NaN` for `NaN`.
- A negative real promotes to `Complex` unless `predictable` is enabled.
- `BigNumber`, `Complex`, `Unit`, and collection inputs have dedicated rows.

## Examples

### Basic Examples

```ts
log10(10000); // => 4
```

### Scope

```ts
log10([1, 10]); // => [0, 1]
```

### Properties and Relations

```ts
log10(0.001); // => -3
```

## See Also

[`log`](<../../../matrix/(root)/d-l/log.md>), [`log2`](log2.md), [`log1p`](log1p.md), and [`pow`](../m-s/pow.md).
