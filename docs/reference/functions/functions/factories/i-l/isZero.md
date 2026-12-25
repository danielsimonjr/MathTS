# isZero

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-02.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-02.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
isZero(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
isZero(...args: unknown[]): unknown
```

**See Also:** [`divideScalar`](../d-h/divideScalar.md) · [`hasNumericValue`](../d-h/hasNumericValue.md) · [`isFinite`](isFinite.md) · [`parseNumberWithConfig`](../m-r/parseNumberWithConfig.md)
<!-- END GENERATED -->

Whether a value is zero.

## Details

- Element-wise on an array or matrix, scalar on its own; `true` for `0`, `0n`, the zero `BigNumber` and `Fraction`, and `false` everywhere else.
- A `Complex` is zero when both parts are zero, so `isZero(complex(0, 0))` is `true`.

## Examples

### Basic Examples

```ts
isZero(0); // => true
isZero([0, 1]); // => [true,false]
```

## See Also

[`isPositive`](isPositive.md) and [`isNegative`](isNegative.md) split the non-zero half-planes, and [`isNaN`](isNaN.md) marks the entries no comparison can rank.
