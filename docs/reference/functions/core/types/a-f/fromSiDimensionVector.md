# fromSiDimensionVector

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/si-dimension-vector.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/si-dimension-vector.ts)

**Surfaces:** package root

**Usage**

```ts
fromSiDimensionVector(vector: readonly SiDimensionExponent[]): number[]
```

**See Also:** [`fromSiDimensions`](fromSiDimensions.md) · [`toSiDimensionVector`](../r-u/toSiDimensionVector.md) · [`toSiDimensions`](../r-u/toSiDimensions.md)
<!-- END GENERATED -->

Map `[L, M, T, I, Θ, N, J]` onto a length-10 unit exponent vector.

## Details

- `fromSiDimensionVector(vector)` takes seven components, each a finite `number` or a `Fraction`; a non-integer number converts with `Fraction.fromNumber`, a `Fraction` is used as-is, and every component is reduced with `Fraction.toNumber` for the `number[]` result.
- A vector of another length throws `TypeError`.
- Angle, bit and solid angle are 0 in the result: the 7-vector has no place for them.

## Examples

### Basic Examples

```ts
fromSiDimensionVector([1, 1, -2, 0, 0, 0, 0]); // => [1,1,-2,0,0,0,0,0,0,0]
```

## See Also

[`toSiDimensionVector`](../r-u/toSiDimensionVector.md) is the inverse mapping., [`fromSiDimensions`](fromSiDimensions.md) takes the `Dimensions` record instead..
