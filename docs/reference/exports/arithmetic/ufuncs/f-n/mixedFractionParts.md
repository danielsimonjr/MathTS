# mixedFractionParts

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/division-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/division-rounding.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
mixedFractionParts(args_0: BigNumber): [BigNumber, BigNumber]
mixedFractionParts(args_0: Complex): [Complex, Complex]
mixedFractionParts(args_0: Fraction): [Fraction, Fraction]
mixedFractionParts(args_0: bigint): [bigint, bigint]
mixedFractionParts(args_0: number): [number, number]
mixedFractionParts(...args: unknown[]): unknown
```

**See Also:** [`around`](../a-e/around.md) · [`ceilTo`](../a-e/ceilTo.md) · [`divmod`](../a-e/divmod.md) · [`floorTo`](floorTo.md) · [`fmod`](fmod.md) · [`fractionalPart`](fractionalPart.md) · [`idivide`](idivide.md) · [`integerPart`](integerPart.md)
<!-- END GENERATED -->

Split a value into `[integerPart, fractionalPart]`.

## Details

- `mixedFractionParts(x)` returns `[integerPart(x), fractionalPart(x)]` in Mathematica order.
- The order is the opposite of `modf`, which returns `[fractional, integral]`.
- `Complex`, `BigNumber`, `Fraction`, and collection inputs follow the same decomposition.

## Examples

### Basic Examples

```ts
mixedFractionParts(-2.75); // => [-2, -0.75]
```

### Scope

```ts
mixedFractionParts([2.75, -2.75]); // => [[2, 0.75], [-2, -0.75]]
```

### Properties and Relations

```ts
mixedFractionParts(5n); // => [5n, 0n]
```

## See Also

[`integerPart`](integerPart.md), [`fractionalPart`](fractionalPart.md), [`modf`](modf.md), and [`quotient`](../p-s/quotient.md).
