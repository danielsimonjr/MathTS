# ContinuedFractionK

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/discrete-calculus/shift-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/discrete-calculus/shift-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
ContinuedFractionK(f: string | number, g: string | number, range: readonly [string, number, number], options: ContinuedFractionOptions & { exact: true }): string
ContinuedFractionK(f: string | number, g: string | number, range: readonly [string, number, number], options?: ContinuedFractionOptions & { exact?: false }): number
ContinuedFractionK(f: string | number, g: string | number, range: readonly [string, number, number], options: ContinuedFractionOptions = {}): number | string
```

**See Also:** [`Casoratian`](Casoratian.md) · [`DiscreteRatio`](../d-1/DiscreteRatio.md) · [`DiscreteShift`](../d-1/DiscreteShift.md) · [`RFixedPoints`](../r/RFixedPoints.md) · [`RStabilityConditions`](../r/RStabilityConditions.md)
<!-- END GENERATED -->

A generalized continued fraction, finite or infinite.

## Details

- `ContinuedFractionK(f, g, [k, first, last], options?)` returns the value of the continued fraction `f1/(g1 + f2/(g2 + ...))` over the index range; `last` can be `Infinity`.
- By default the value is a number (relative tolerance 1e-15); `options.exact: true` returns the exact value as text, with a finite range.
- Throws a RangeError when an infinite fraction does not converge.

## Examples

### Basic Examples

```ts
ContinuedFractionK('1', '1', ['k', 1, Infinity]); // => 0.6180339887498943
ContinuedFractionK('1', 'k', ['k', 1, 4], { exact: true }); // => '30/43'
```

## See Also

[`Convergents`](Convergents.md), [`confrac`](../c-2/confrac.md), [`FactorSquareFreeList`](../f-1/FactorSquareFreeList.md).
