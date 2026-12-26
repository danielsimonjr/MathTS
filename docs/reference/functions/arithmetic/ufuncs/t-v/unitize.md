# unitize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/bits-and-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/bits-and-predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
unitize(args_0: BigNumber): number
unitize(args_0: Complex): number
unitize(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
unitize(args_0: Fraction): number
unitize(args_0: bigint): number
unitize(args_0: number): number
unitize(...args: unknown[]): unknown
```

**See Also:** [`bitget`](../a-e/bitget.md) · [`bitset`](../a-e/bitset.md) · [`bitwiseCount`](../a-e/bitwiseCount.md) · [`boole`](../a-e/boole.md) · [`cantorStaircase`](../a-e/cantorStaircase.md) · [`functionInjective`](../f-n/functionInjective.md) · [`functionSign`](../f-n/functionSign.md) · [`heaviside`](../f-n/heaviside.md)
<!-- END GENERATED -->

Return `0` for zero and `1` for any nonzero value.

## Details

- `unitize(x)` returns `0` when `x === 0` and `1` otherwise.
- `NaN` propagates as `NaN`.
- `Complex` returns `0` only when both parts are zero; collections map element-wise.

## Examples

### Basic Examples

```ts
unitize(0); // => 0
unitize(3.5); // => 1
```

### Scope

```ts
unitize([0, -2, 3]); // => [0, 1, 1]
```

### Properties and Relations

```ts
unitize(new Complex(0, 1)); // => 1
```

## See Also

[`boole`](../a-e/boole.md), [`heaviside`](../f-n/heaviside.md), and [`realSign`](../p-s/realSign.md).
