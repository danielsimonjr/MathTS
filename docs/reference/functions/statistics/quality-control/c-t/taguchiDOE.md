# taguchiDOE

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/quality-control/taguchi.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/quality-control/taguchi.ts)

**Surfaces:** functions export

**Usage**

```ts
taguchiDOE(spec: TaguchiArrayName | number | readonly number[], opts?: TaguchiDOEOptions): TaguchiDOEResult
```

**See Also:** [`mtaguchi`](mtaguchi.md) · [`taguchi`](taguchi.md) · [`taguchiTypes`](taguchiTypes.md)
<!-- END GENERATED -->

Structured Taguchi DOE object with built-in signal-to-noise analysis.

## Details

- `taguchiDOE(spec, opts?)` takes the array name, factor count or per-factor level counts, with `numFactors`, `levels`, `levelValues` and `factorNames`; the object carries the array metadata and the S/N analysis.

## Examples

### Basic Examples

```ts
taguchiDOE('L8').numRuns; // => 8
```

## See Also

{taguchi@quality-control} is the matrix form.
