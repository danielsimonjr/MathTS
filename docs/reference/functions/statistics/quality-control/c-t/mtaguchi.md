# mtaguchi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/quality-control/taguchi.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/quality-control/taguchi.ts)

**Surfaces:** functions export

**Usage**

```ts
mtaguchi(factorLevels: readonly number[]): number[][]
mtaguchi(innerSpec: TaguchiArrayName | number | readonly number[], outerSpec: TaguchiArrayName | number | readonly number[]): MTaguchiResult
```

**See Also:** [`taguchi`](taguchi.md) · [`taguchiDOE`](taguchiDOE.md) · [`taguchiTypes`](taguchiTypes.md)
<!-- END GENERATED -->

Mixed-level or crossed (inner x outer) robust parameter design (the Mathcad name).

## Details

- `mtaguchi(factorLevels)` picks a mixed-level orthogonal array (for example L18 for `[2, 3, 3, 3]`); `mtaguchi(innerSpec, outerSpec)` crosses the control array with the noise array and returns `{ innerDesign, outerDesign, crossedDesign, analyzeSN }`.

## Examples

### Basic Examples

```ts
mtaguchi([2, 3, 3, 3]).length; // => 18
```

## See Also

{taguchi@quality-control} is the single-array form.
