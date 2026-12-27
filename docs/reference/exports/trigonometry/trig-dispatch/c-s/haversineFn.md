# haversineFn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trig-variants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trig-variants.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
haversineFn(x: number): number
haversineFn(x: Fraction): number
haversineFn(x: NumberTypedArray): Float64Array
haversineFn(x: number[]): number[]
haversineFn(x: number[][]): number[][]
haversineFn(x: readonly ElementwiseLeaf[]): unknown[]
haversineFn(x: DenseMatrix): DenseMatrix
haversineFn(x: SparseMatrix): SparseMatrix
haversineFn(x: TrigMatrix): TrigMatrix
haversineFn(x: unknown): unknown
```

**See Also:** [`dmsList`](dmsList.md) · [`fromDMS`](fromDMS.md) · [`gudermannian`](gudermannian.md) · [`inverseGudermannian`](inverseGudermannian.md) · [`inverseHaversine`](inverseHaversine.md) · [`sincUnnormalized`](sincUnnormalized.md)
<!-- END GENERATED -->

Trigonometric haversine `hav(z) = sin(z / 2)^2`.

## Details

- Computed as `sin(z / 2)^2`, accurate near `z = 0` without cancellation.
- Returns values in `[0, 1]`.
- Named `haversineFn` to leave the geodesic great-circle `haversine` function untouched.

## Examples

### Basic Examples

```ts
haversineFn(0); // => 0
haversineFn(Math.PI); // => 1
```

### Properties and Relations

```ts
haversineFn(Math.PI) === 1; // => true
```

## See Also

[`inverseHaversine`](inverseHaversine.md) for the inverse mapping.
