# mixtureDOE

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/response-surface.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/response-surface.ts)

**Surfaces:** functions export

**Usage**

```ts
mixtureDOE(numComponents: number, opts?: MixtureDOEOptions): MixtureDOEResult
```

**See Also:** [`bbdesign`](../a-e/bbdesign.md) · [`boxbehnken`](../a-e/boxbehnken.md) · [`boxwilson`](../a-e/boxwilson.md) · [`ccdesign`](../a-e/ccdesign.md) · [`responseSurfaceDOE`](../r-w/responseSurfaceDOE.md)
<!-- END GENERATED -->

Mixture design on the unit simplex, optionally in a constrained sub-simplex.

## Details

- `mixtureDOE(q, opts?)` takes the component count and the design `type` and `degree` (for example 'simplex-centroid' of degree 2), with component `bounds`, component names, replicates and randomization.

## Examples

### Basic Examples

```ts
mixtureDOE(3, { type: 'simplex-centroid', degree: 2 }) instanceof Object; // => true
```

## See Also

[`responseSurfaceDOE`](../r-w/responseSurfaceDOE.md) is the process-variables form.
