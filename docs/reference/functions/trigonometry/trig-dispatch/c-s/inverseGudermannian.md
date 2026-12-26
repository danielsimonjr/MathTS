# inverseGudermannian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trig-variants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trig-variants.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
inverseGudermannian(x: number): number
inverseGudermannian(x: Fraction): number
inverseGudermannian(x: NumberTypedArray): Float64Array
inverseGudermannian(x: number[]): number[]
inverseGudermannian(x: number[][]): number[][]
inverseGudermannian(x: readonly ElementwiseLeaf[]): unknown[]
inverseGudermannian(x: DenseMatrix): DenseMatrix
inverseGudermannian(x: SparseMatrix): SparseMatrix
inverseGudermannian(x: TrigMatrix): TrigMatrix
inverseGudermannian(x: unknown): unknown
```

**See Also:** [`dmsList`](dmsList.md) · [`fromDMS`](fromDMS.md) · [`gudermannian`](gudermannian.md) · [`haversineFn`](haversineFn.md) · [`inverseHaversine`](inverseHaversine.md) · [`sincUnnormalized`](sincUnnormalized.md)
<!-- END GENERATED -->

Inverse Gudermannian function `gd^-1(x) = asinh(tan(x))`.

## Details

- Maps `(-pi/2, pi/2)` onto `(-Infinity, Infinity)`, returning `±Infinity` at `±pi/2`.
- Returns `NaN` for `|x| > pi/2` or non-finite input.
- Accepts `number`, `Fraction`, `Float64Array`, `Array`, and `Matrix` inputs.

## Examples

### Basic Examples

```ts
inverseGudermannian(0); // => 0
inverseGudermannian(0.5); // => 0.5222381032784403
```

### Possible Issues

```ts
inverseGudermannian(Math.PI / 2); // => Infinity
inverseGudermannian(2); // => NaN
```

## See Also

[`gudermannian`](gudermannian.md) for the forward mapping.
