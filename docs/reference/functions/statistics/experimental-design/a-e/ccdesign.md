# ccdesign

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/response-surface.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/response-surface.ts)

**Surfaces:** functions export

**Usage**

```ts
ccdesign(numFactors: number, opts?: CcDesignOptions): number[][]
```

**See Also:** [`bbdesign`](bbdesign.md) · [`boxbehnken`](boxbehnken.md) · [`boxwilson`](boxwilson.md) · [`mixtureDOE`](../f-q/mixtureDOE.md) · [`responseSurfaceDOE`](../r-w/responseSurfaceDOE.md)
<!-- END GENERATED -->

Central composite design: cube block, axial points and center points (MATLAB `ccdesign`).

## Details

- `ccdesign(n, opts?)` combines a 2-level factorial block, `2n` axial points at `±alpha` and `center` center runs; `type` is 'circumscribed', 'inscribed' or 'faced', with `alpha` override, `fraction` and `center`.

## Examples

### Basic Examples

```ts
ccdesign(2).length; // => 13
```

## See Also

{boxwilson@experimental-design} is the Mathcad form; {bbdesign@experimental-design} is the spherical alternative.
