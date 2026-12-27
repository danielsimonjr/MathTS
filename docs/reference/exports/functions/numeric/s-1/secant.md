# secant

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/root-finding/open-root-finders.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/root-finding/open-root-finders.ts)

**Surfaces:** functions export

**Usage**

```ts
secant(f: (x: f64) => f64, x0: f64, x1: f64, opts?: SecantOptions): f64
secant(f: (x: UnitInstance) => NumericOrUnit, x0: UnitInstance, x1: UnitInstance, opts?: SecantOptions): UnitInstance
secant(f: (x: f64) => UnitInstance, x0: f64, x1: f64, opts?: SecantOptions): f64
secant(f: (x: NumericOrUnit) => NumericOrUnit, x0: NumericOrUnit, x1: NumericOrUnit, opts?: SecantOptions): NumericOrUnit
secant(f: (x: never) => unknown, x0: NumericOrUnit, x1: NumericOrUnit, opts?: SecantOptions): NumericOrUnit
```

**See Also:** [`halley`](../g-h/halley.md) · [`newton`](../n/newton.md)
<!-- END GENERATED -->

Secant-method root of a scalar function.

## Details

- `secant(f, x0, x1, opts?)` walks the secant line between two iterates toward the zero, derivative-free; the tolerances and iteration budget follow the open-root convention.
- The units of both starts must agree; convergence throws when the iteration stalls.

## Examples

### Basic Examples

```ts
secant((x) => x * x - 2, 1, 2); // => 1.4142135623730954
```

## See Also

[`newton`](../n/newton.md) uses one start plus a derivative, [`halley`](../g-h/halley.md) the second derivative, and [`rootScalar`](../r-1/rootScalar.md) dispatches the family.
