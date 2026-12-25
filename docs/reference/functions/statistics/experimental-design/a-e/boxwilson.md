# boxwilson

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/response-surface.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/response-surface.ts)

**Surfaces:** functions export

**Usage**

```ts
boxwilson(numFactors: number, opts?: BoxWilsonOptions): number[][]
```

**See Also:** [`bbdesign`](bbdesign.md) · [`boxbehnken`](boxbehnken.md) · [`ccdesign`](ccdesign.md) · [`mixtureDOE`](../f-q/mixtureDOE.md) · [`responseSurfaceDOE`](../r-w/responseSurfaceDOE.md)
<!-- END GENERATED -->

Box-Wilson central composite design with bounds, replicates and randomization.

## Details

- `boxwilson(n, opts?)` wraps `ccdesign` with the natural `bounds`, replicate and randomization post-processing.

## Examples

### Basic Examples

```ts
boxwilson(2).length; // => 13
```

## See Also

{ccdesign@experimental-design} is the MATLAB form.
