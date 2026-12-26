# inverseHaversine

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trig-variants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trig-variants.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
inverseHaversine(x: number): number
inverseHaversine(x: Fraction): number
inverseHaversine(x: NumberTypedArray): Float64Array
inverseHaversine(x: number[]): number[]
inverseHaversine(x: number[][]): number[][]
inverseHaversine(x: readonly ElementwiseLeaf[]): unknown[]
inverseHaversine(x: DenseMatrix): DenseMatrix
inverseHaversine(x: SparseMatrix): SparseMatrix
inverseHaversine(x: TrigMatrix): TrigMatrix
inverseHaversine(x: unknown): unknown
```

**See Also:** [`dmsList`](dmsList.md) · [`fromDMS`](fromDMS.md) · [`gudermannian`](gudermannian.md) · [`haversineFn`](haversineFn.md) · [`inverseGudermannian`](inverseGudermannian.md) · [`sincUnnormalized`](sincUnnormalized.md)
<!-- END GENERATED -->

Inverse trigonometric haversine `hav^-1(y) = 2 * asin(sqrt(y))`.

## Details

- Maps `[0, 1]` onto `[0, pi]` with full double precision near both `0` and `1`.
- Uses `2 * acos(sqrt(1 - y))` for `y > 0.5` to preserve precision near `y = 1`.
- Returns `NaN` outside `[0, 1]`.

## Examples

### Basic Examples

```ts
inverseHaversine(0); // => 0
inverseHaversine(1); // => 3.141592653589793
```

### Possible Issues

```ts
inverseHaversine(-0.5); // => NaN
```

## See Also

[`haversineFn`](haversineFn.md) for the forward mapping.
