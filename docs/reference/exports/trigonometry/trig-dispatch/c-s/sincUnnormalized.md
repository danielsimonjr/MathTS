# sincUnnormalized

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trig-variants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trig-variants.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
sincUnnormalized(x: Complex): Complex
sincUnnormalized(x: number): number
sincUnnormalized(x: Fraction): number
sincUnnormalized(x: NumberTypedArray): Float64Array
sincUnnormalized(x: number[]): number[]
sincUnnormalized(x: number[][]): number[][]
sincUnnormalized(x: readonly ElementwiseLeaf[]): unknown[]
sincUnnormalized(x: DenseMatrix): DenseMatrix
sincUnnormalized(x: SparseMatrix): SparseMatrix
sincUnnormalized(x: TrigMatrix): TrigMatrix
sincUnnormalized(x: unknown): unknown
```

**See Also:** [`dmsList`](dmsList.md) · [`fromDMS`](fromDMS.md) · [`gudermannian`](gudermannian.md) · [`haversineFn`](haversineFn.md) · [`inverseGudermannian`](inverseGudermannian.md) · [`inverseHaversine`](inverseHaversine.md)
<!-- END GENERATED -->

Unnormalized cardinal sine `sin(x) / x` with `sincUnnormalized(0) = 1`.

## Details

- Returns `1` at `0` and `0` at `±Infinity`.
- For `|x| < 1e-4` uses a Taylor series to avoid cancellation.
- Supports `number`, `Complex`, `Fraction`, `Float64Array`, `Array`, and `Matrix` inputs.
- Named `sincUnnormalized` to leave the normalized NumPy-convention `sinc` untouched.

## Examples

### Basic Examples

```ts
sincUnnormalized(0); // => 1
sincUnnormalized(1); // => 0.8414709848078965
```

### Possible Issues

```ts
sincUnnormalized(Math.PI); // => 3.8981718325193755e-17
sincUnnormalized(Infinity); // => 0
```

## See Also

[`sin`](sin.md), [`haversineFn`](haversineFn.md), and the normalized [`sinc`](../../../functions/signal/s-1/sinc.md) in the signal package.
