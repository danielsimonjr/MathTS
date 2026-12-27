# halley

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/root-finding/open-root-finders.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/root-finding/open-root-finders.ts)

**Surfaces:** functions export

**Usage**

```ts
halley(f: (x: f64) => f64, x0: f64, opts?: HalleyOptions<f64>): f64
halley(f: (x: UnitInstance) => NumericOrUnit, x0: UnitInstance, opts?: HalleyOptions<UnitInstance>): UnitInstance
halley(f: (x: f64) => UnitInstance, x0: f64, opts?: HalleyOptions<f64>): f64
halley(f: (x: NumericOrUnit) => NumericOrUnit, x0: NumericOrUnit, opts?: HalleyOptions<NumericOrUnit>): NumericOrUnit
halley(f: (x: never) => unknown, x0: NumericOrUnit, opts?: HalleyOptions<never>): NumericOrUnit
```

**See Also:** [`newton`](../n/newton.md) · [`secant`](../s-1/secant.md)
<!-- END GENERATED -->

Root of a scalar function by Halley's cubic method.

## Details

- `halley(f, x0, opts?)` iterates `x <- x - 2 f f' / (2 f'^2 - f f'')`, converging cubically near a simple root.
- Missing derivatives come from central differences with step `max(1, |x|) * cbrt(eps)`; `opts.fprime` and `opts.fprime2` take analytic derivatives, and `opts.tol`/`opts.maxIter` bound the run.
- Plain numbers and unit-bearing values both pass end to end.

## Examples

### Basic Examples

The cube root of 2 in one step from 1:

```ts
halley((x) => x ** 3 - 2, 1); // => 1.2599210498948732
```

## See Also

[`newton`](../n/newton.md) is the quadratic-order form, [`secant`](../s-1/secant.md) the derivative-free one, and [`bisect`](../b-1/bisect.md) the bracketing fallback.
