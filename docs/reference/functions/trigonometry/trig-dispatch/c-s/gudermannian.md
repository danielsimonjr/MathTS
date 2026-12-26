# gudermannian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trig-variants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trig-variants.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
gudermannian(x: number): number
gudermannian(x: Fraction): number
gudermannian(x: NumberTypedArray): Float64Array
gudermannian(x: number[]): number[]
gudermannian(x: number[][]): number[][]
gudermannian(x: readonly ElementwiseLeaf[]): unknown[]
gudermannian(x: DenseMatrix): DenseMatrix
gudermannian(x: SparseMatrix): SparseMatrix
gudermannian(x: TrigMatrix): TrigMatrix
gudermannian(x: unknown): unknown
```

**See Also:** [`dmsList`](dmsList.md) · [`fromDMS`](fromDMS.md) · [`haversineFn`](haversineFn.md) · [`inverseGudermannian`](inverseGudermannian.md) · [`inverseHaversine`](inverseHaversine.md) · [`sincUnnormalized`](sincUnnormalized.md)
<!-- END GENERATED -->

Gudermannian function `gd(x) = atan(sinh(x))`.

## Details

- Maps `(-Infinity, Infinity)` onto `(-pi/2, pi/2)`, with `gudermannian(±Infinity) = ±pi/2`.
- For `|x| >= 40` returns `±pi/2` directly, avoiding `sinh` overflow.
- Accepts `number`, `Fraction`, `Float64Array`, `Array`, and `Matrix` inputs.

## Examples

### Basic Examples

```ts
gudermannian(0); // => 0
gudermannian(1); // => 0.8657694832396586
```

### Possible Issues

```ts
gudermannian(Infinity); // => 1.5707963267948966
gudermannian(-Infinity); // => -1.5707963267948966
```

## See Also

[`inverseGudermannian`](inverseGudermannian.md) for the inverse mapping.
