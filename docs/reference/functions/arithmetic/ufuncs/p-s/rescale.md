# rescale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/bits-and-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/bits-and-predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rescale(args_0: Float64Array<ArrayBufferLike>): unknown
rescale(args_0: Float64Array<ArrayBufferLike>, args_1: number, args_2: number): unknown
rescale(...args: unknown[]): unknown
```

**See Also:** [`bitget`](../a-e/bitget.md) · [`bitset`](../a-e/bitset.md) · [`bitwiseCount`](../a-e/bitwiseCount.md) · [`boole`](../a-e/boole.md) · [`cantorStaircase`](../a-e/cantorStaircase.md) · [`functionInjective`](../f-n/functionInjective.md) · [`functionSign`](../f-n/functionSign.md) · [`heaviside`](../f-n/heaviside.md)
<!-- END GENERATED -->

Linearly rescale values between intervals.

## Details

- `rescale(x, [min, max])` maps the source interval to `[0, 1]`.
- `rescale(x, [min, max], [ymin, ymax])` maps to the given target interval.
- `rescale(list)` uses the observed minimum and maximum of the list as the source interval.
- When the source bounds are equal, the result is the midpoint if `x === min`, otherwise `NaN`.

## Examples

### Basic Examples

```ts
rescale(5, [0, 10]); // => 0.5
rescale(5, [0, 10], [-1, 1]); // => 0
```

### Scope

```ts
rescale([0, 5, 10]); // => [0, 0.5, 1]
```

### Properties and Relations

```ts
rescale(5, [5, 5], [2, 6]); // => 4
```

## See Also

[`unitize`](../t-v/unitize.md), [`normalize`](../../../statistics/descriptive-measures/m-o/normalize.md), and `lerp`.
