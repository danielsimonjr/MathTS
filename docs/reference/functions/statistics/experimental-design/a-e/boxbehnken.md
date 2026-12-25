# boxbehnken

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/response-surface.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/response-surface.ts)

**Surfaces:** functions export

**Usage**

```ts
boxbehnken(numFactors: number, opts?: BoxBehnkenOptions): number[][]
```

**See Also:** [`bbdesign`](bbdesign.md) · [`boxwilson`](boxwilson.md) · [`ccdesign`](ccdesign.md) · [`mixtureDOE`](../f-q/mixtureDOE.md) · [`responseSurfaceDOE`](../r-w/responseSurfaceDOE.md)
<!-- END GENERATED -->

Box-Behnken design with natural bounds, replicates and randomization (the Mathcad form).

## Details

- `boxbehnken(n)` gives the same coded design as `bbdesign`; `{ center, replicates, bounds, randomize, seed }` post-process it.

## Examples

### Basic Examples

```ts
boxbehnken(3).length; // => 15
```

## See Also

{bbdesign@experimental-design} is the MATLAB form.
