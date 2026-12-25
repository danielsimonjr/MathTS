# bbdesign

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/response-surface.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/response-surface.ts)

**Surfaces:** functions export

**Usage**

```ts
bbdesign(numFactors: number, opts?: BbDesignOptions): number[][]
```

**See Also:** [`boxbehnken`](boxbehnken.md) · [`boxwilson`](boxwilson.md) · [`ccdesign`](ccdesign.md) · [`mixtureDOE`](../f-q/mixtureDOE.md) · [`responseSurfaceDOE`](../r-w/responseSurfaceDOE.md)
<!-- END GENERATED -->

Box-Behnken response surface design in {-1, 0, +1} (MATLAB `bbdesign`).

## Details

- Standard row counts with default center points: 3 factors give 15 rows, 4 give 27, 5 give 46, 6 give 54 (blocked) and 7 give 62; `{ center }` sets the center-point count.

## Examples

### Basic Examples

```ts
bbdesign(3).length; // => 15
bbdesign(3)[0]; // => [-1, -1, 0]
```

## See Also

{boxbehnken@experimental-design} is the Mathcad form with bounds; {ccdesign@experimental-design} is the axial design.
