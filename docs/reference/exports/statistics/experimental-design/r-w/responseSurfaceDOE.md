# responseSurfaceDOE

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/response-surface.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/response-surface.ts)

**Surfaces:** functions export

**Usage**

```ts
responseSurfaceDOE(numFactors: number, opts?: ResponseSurfaceDOEOptions): ResponseSurfaceDOEResult
```

**See Also:** [`bbdesign`](../a-e/bbdesign.md) · [`boxbehnken`](../a-e/boxbehnken.md) · [`boxwilson`](../a-e/boxwilson.md) · [`ccdesign`](../a-e/ccdesign.md) · [`mixtureDOE`](../f-q/mixtureDOE.md)
<!-- END GENERATED -->

Structured response-surface design object over the 'ccd' or 'boxbehnken' method.

## Details

- `responseSurfaceDOE(numFactors, opts?)` builds the design of the `method` and returns the labeled object `design`, `codedDesign`, `method`, `alpha`, `factorNames`, `numRuns` and `numFactors`.

## Examples

### Basic Examples

```ts
const r = responseSurfaceDOE(3, { method: 'boxbehnken' });
r.numRuns; // => 15
```

## See Also

[`ccdesign`](../a-e/ccdesign.md) and [`bbdesign`](../a-e/bbdesign.md) are the matrix forms.
