# simpson

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/integration.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/integration.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
simpson(f: (x: number) => number, a: number, b: number, n?: number): number
simpson(f: (x: UnitInstance) => UnitInstance, a: UnitInstance, b: UnitInstance, n?: number): NumericOrUnit
simpson(f: (x: UnitInstance) => number, a: UnitInstance, b: UnitInstance, n?: number): NumericOrUnit
simpson(f: (x: number) => UnitInstance, a: number, b: number, n?: number): NumericOrUnit
simpson(f: (x: NumericOrUnit) => NumericOrUnit, a: NumericOrUnit, b: NumericOrUnit, n?: number): NumericOrUnit
simpson(y: readonly number[] | Float64Array, xOrDxOrOpts?: NDNumericInput | number | SampleIntegralOptions, opts?: { axis?: number }): number
simpson(y: NDNumericInput, xOrDxOrOpts?: NDNumericInput | number | SampleIntegralOptions, opts?: { axis?: number }): NDNumericArray
simpson(fOrY: ((x: never) => unknown) | NDNumericInput, aOrX?: NumericOrUnit | NDNumericInput | SampleIntegralOptions, bOrOpts?: NumericOrUnit | { axis?: number }, n: number = 100): NDNumericArray | NumericOrUnit
```

**Aliases:** `simpsons`

**See Also:** [`gaussQuad`](../g/gaussQuad.md) · [`parallelGaussQuad`](../p-1/parallelGaussQuad.md) · [`parallelRomberg`](../p-1/parallelRomberg.md) · [`romberg`](../r-2/romberg.md) · [`simpsonF64`](simpsonF64.md) · [`trapz`](../t-1/trapz.md) · [`validateClosureSource`](../u-v/validateClosureSource.md)
<!-- END GENERATED -->

Simpson's 1/3-rule integration, over a callable or over sampled data (SciPy `integrate.simpson`).

## Details

- `f, a, b` — Callable form over `[a, b]` with `n` (default 100) samples.
- `y, xOrDxOrOpts` — Sample-array form along `axis`, uniform or non-uniform, odd or even sample counts.

## Examples

### Basic Examples

```ts
simpson((x) => x * x, 0, 1); // => 0.3333333333333334
simpson([0, 1, 4], [0, 1, 2]); // => 2.6666666666666665
```

## See Also

[[`trapz`](../t-1/trapz.md)](../t-1/trapz.md) is the lower-order rule.
