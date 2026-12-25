# divideScalar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-02.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-02.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
divideScalar(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
divideScalar(...args: unknown[]): unknown
```

**See Also:** [`hasNumericValue`](hasNumericValue.md) · [`isFinite`](../i-l/isFinite.md) · [`isZero`](../i-l/isZero.md) · [`parseNumberWithConfig`](../m-r/parseNumberWithConfig.md)
<!-- END GENERATED -->

Divide two scalar values with typed dispatch over the numeric types.

## Details

- The signatures cover `number`, `bigint`, `Complex`, `Fraction`, `BigNumber` and `Unit`. A division by a scalar zero gives IEEE semantics for numbers, so `divideScalar(1, 0)` is `Infinity`.
- As with `addScalar`, collections are not dispatched: the element-wise division of arrays belongs to `dotDivide` in this category.
- The scalar decomposition factories bind this as their `divide` dependency, which is why a `Fraction` divide keeps an exact rational through the factory layer.

## Examples

### Basic Examples

```ts
divideScalar(10, 4); // => 2.5
divideScalar(1, 0); // => Infinity
```

## See Also

[`dotDivide`](dotDivide.md) is the element-wise twin, and [`addScalar`](../a-c/addScalar.md) and [`multiplyScalar`](../m-r/multiplyScalar.md) complete the scalar trio.
