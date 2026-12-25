# trapz

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/integration.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/integration.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
trapz(samples: readonly number[] | Float64Array | VectorMatrix, xOrDxOrOpts?: NDNumericInput | number | SampleIntegralOptions, opts?: { axis?: number; }): number
trapz(samples: NumericOrUnitVector, xOrDxOrOpts?: NumericOrUnitVector): NumericOrUnit
trapz(samples: NDNumericInput, xOrDxOrOpts?: NDNumericInput | number | SampleIntegralOptions, opts?: { axis?: number; }): NDNumericArray
```

**See Also:** [`gaussQuad`](../g/gaussQuad.md) · [`parallelGaussQuad`](../p-1/parallelGaussQuad.md) · [`parallelRomberg`](../p-1/parallelRomberg.md) · [`romberg`](../r-2/romberg.md) · [`simpson`](../s-2/simpson.md) · [`simpsonF64`](../s-2/simpsonF64.md) · [`validateClosureSource`](../u-v/validateClosureSource.md)
<!-- END GENERATED -->
