# romberg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/integration.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/integration.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
romberg(f: (x: number) => number, a: number, b: number, tol?: number, options?: RombergOptions): number
romberg(y: readonly number[] | Float64Array, dxOrOpts?: number | RombOptions, opts?: { axis?: number }): number
romberg(y: NDNumericInput, dxOrOpts?: number | RombOptions, opts?: { axis?: number }): NDNumericArray
romberg(f: (x: UnitInstance) => UnitInstance, a: UnitInstance, b: UnitInstance, tol?: NumericOrUnit, options?: RombergOptions): NumericOrUnit
romberg(f: (x: UnitInstance) => number, a: UnitInstance, b: UnitInstance, tol?: NumericOrUnit, options?: RombergOptions): NumericOrUnit
romberg(f: (x: number) => UnitInstance, a: number, b: number, tol?: NumericOrUnit, options?: RombergOptions): NumericOrUnit
romberg(f: (x: NumericOrUnit) => NumericOrUnit, a: NumericOrUnit, b: NumericOrUnit, tol?: NumericOrUnit, options?: RombergOptions): NumericOrUnit
romberg(f: ((x: never) => unknown) | NDNumericInput, a?: NumericOrUnit | RombOptions, b?: NumericOrUnit | { axis?: number }, tol: NumericOrUnit = 1e-12, options: RombergOptions = {}): NumericOrUnit | NDNumericArray
```

**See Also:** [`gaussQuad`](../g/gaussQuad.md) · [`parallelGaussQuad`](../p-1/parallelGaussQuad.md) · [`parallelRomberg`](../p-1/parallelRomberg.md) · [`simpson`](../s-2/simpson.md) · [`simpsonF64`](../s-2/simpsonF64.md) · [`trapz`](../t-1/trapz.md) · [`validateClosureSource`](../u-v/validateClosureSource.md)
<!-- END GENERATED -->

Romberg integration by Richardson extrapolation on the trapezoidal rule.

## Details

- `f` — Integrand callable.
- `a`, `b` — Integration bounds.
- `tol` — Error tolerance (default 1e-10).

## Examples

### Basic Examples

```ts
romberg(Math.sin, 0, Math.PI); // => 1.9999999999999996
```

## See Also

[`gaussQuad`](../g/gaussQuad.md) uses fixed nodes instead.
