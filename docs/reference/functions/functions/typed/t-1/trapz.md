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

Trapezoidal integration over a 1-D or N-D array of samples (`numpy.trapezoid`).

## Details

- `y` — Integrand samples; Units supported (the result carries integrand unit times abscissa unit).
- `xOrDxOrOpts` — Coordinate array, scalar uniform `dx`, or an options object with `axis`.

## Examples

### Basic Examples

```ts
trapz([1, 2, 3], [0, 1, 2]); // => 4
trapz([1, 2, 3], 0.5); // => 2
trapz(
  [
    [1, 2, 3],
    [4, 5, 6],
  ],
  { axis: 0 }
); // => [2.5, 3.5, 4.5]
```

## See Also

[[`simpson`](../s-2/simpson.md)](../s-2/simpson.md) is the higher-order rule, [[`nintegrate`](../n-1/nintegrate.md)](../n-1/nintegrate.md) is the callable form.
