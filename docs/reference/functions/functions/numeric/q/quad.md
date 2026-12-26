# quad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/adaptive-quad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/adaptive-quad.ts)

**Surfaces:** functions export

**Usage**

```ts
quad(f: (x: number) => number, a: number, b: number, opts?: AdaptiveQuadOptions): AdaptiveQuadResult
quad(f: (x: number) => readonly number[] | Float64Array, a: number, b: number, opts?: AdaptiveQuadOptions): QuadVecResult<number[]>
quad(f: (x: UnitInstance) => UnitInstance, a: UnitInstance, b: UnitInstance, opts?: AdaptiveQuadOptions): UnitQuadResult
quad(f: (x: UnitInstance) => number, a: UnitInstance, b: UnitInstance, opts?: AdaptiveQuadOptions): UnitQuadResult
quad(f: (x: number) => UnitInstance, a: number, b: number, opts?: AdaptiveQuadOptions): UnitQuadResult
quad(f: (x: NumericOrUnit) => NumericOrUnit | QuadVecOutput, a: NumericOrUnit, b: NumericOrUnit, opts?: AdaptiveQuadOptions): AdaptiveQuadResult | UnitQuadResult | QuadVecResult<NDNumericArray>
quad(f: (x: never) => unknown, a: NumericOrUnit, b: NumericOrUnit, opts?: AdaptiveQuadOptions): AdaptiveQuadResult | UnitQuadResult | QuadVecResult<NDNumericArray>
```

<!-- END GENERATED -->

Iterated adaptive quadrature over a box (SciPy `quad`).

## Details

- `quad(f, a, b)` integrates over one interval with the adaptive Gauss-Kronrod rule, returning `{ value, error, converged }`; infinite limits ride through the same rule.
- Tolerances and subdivision caps come from the options of the module, and the vector-valued variant is `quadVec`.

## Examples

### Basic Examples

The unit integral of `x^2`:

```ts
quad((x) => x * x, 0, 1).value; // => 0.3333333333333323
```

### Properties and Relations

`definiteIntegral` wraps this rule as its default method:

```ts
quad((x) => Math.sin(x), 0, 1).converged; // => true
```

## See Also

[`quadgk`](quadgk.md) exposes the same adaptive family, [`quad2d`](quad2d.md) the box, and [`quadVec`](quadVec.md) the array-valued form.
