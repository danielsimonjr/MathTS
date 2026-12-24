# momentConvert

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/family-core/moments-engine.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/family-core/moments-engine.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
momentConvert(moments: readonly f64[], from: MomentRepresentation, to: MomentRepresentation, opts?: MomentConvertOptions): f64[]
```

<!-- END GENERATED -->

Convert between raw, central, cumulant and factorial moments.

## Details

- `moments` is the sequence in the `from` representation; `to` names the target representation.
- The conversion is exact (no sampling).

## Examples

### Basic Examples

```ts
momentConvert([1, 2, 6], 'raw', 'central'); // => [0, 1, 2]
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`gammaDist`](../g/gammaDist.md), [`poissonDist`](../p-q/poissonDist.md), and [`binomialDist`](../a-b/binomialDist.md).
