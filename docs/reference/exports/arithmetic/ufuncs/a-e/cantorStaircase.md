# cantorStaircase

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/bits-and-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/bits-and-predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cantorStaircase(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
cantorStaircase(args_0: number): number
cantorStaircase(...args: unknown[]): unknown
```

**See Also:** [`bitget`](bitget.md) · [`bitset`](bitset.md) · [`bitwiseCount`](bitwiseCount.md) · [`boole`](boole.md) · [`functionInjective`](../f-n/functionInjective.md) · [`functionSign`](../f-n/functionSign.md) · [`heaviside`](../f-n/heaviside.md) · [`numericalOrder`](../f-n/numericalOrder.md)
<!-- END GENERATED -->

Evaluate the Cantor function (Devil's staircase).

## Details

- `cantorStaircase(x)` returns `0` for `x <= 0` and `1` for `x >= 1`.
- On `(0, 1)`, it computes the ternary-to-binary Cantor expansion.
- A `NaN` input returns `NaN`; collections map element-wise.

## Examples

### Basic Examples

```ts
cantorStaircase(0.5); // => 0.5
```

### Scope

```ts
cantorStaircase([0, 0.5, 1]); // => [0, 0.5, 1]
```

### Properties and Relations

```ts
cantorStaircase(0.25); // => 0.3333333333333333
```

## See Also

[`rescale`](../p-s/rescale.md), [`heaviside`](../f-n/heaviside.md), and [`unitize`](../t-v/unitize.md).
