# derivativeAt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/grad-forward.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/grad-forward.ts)

**Surfaces:** functions export

**Usage**

```ts
derivativeAt(fn: DualFn, x0: number): number
derivativeAt(fn: (x: UnitInstance) => NumericOrUnit, x0: UnitInstance): NumericOrUnit
derivativeAt(fn: (x: number) => UnitInstance, x0: number): NumericOrUnit
derivativeAt(fn: (x: NumericOrUnit) => NumericOrUnit, x0: NumericOrUnit): NumericOrUnit
derivativeAt(fn: (x: never) => unknown, x0: NumericOrUnit): NumericOrUnit
```

**See Also:** [`gradientAt`](../g-n/gradientAt.md) · [`valueAndDerivativeAt`](../t-z/valueAndDerivativeAt.md)
<!-- END GENERATED -->

Exact scalar derivative of a typed function at a point (forward-mode AD).

## Details

- Evaluates `fn` on a seed `Dual` from core and reads the derivative lane, so there are no finite differences: `derivativeAt((x) => multiply(sin(x), x), 2)` is exactly `sin(2) + 2 * cos(2)`.
- The function must be written with the typed arithmetic and transcendentals (`add`, `multiply`, `sin`, `exp`, `sqrt`, ...), which carry `Dual` signatures; a plain `(x) => x * x` throws `TypeError` because plain operators do not propagate the lane.
- `x0` is finite by check; a non-function argument throws `TypeError`.
- When the point or the result carries a physical `Unit`, the derivative is computed by Ridders' Richardson-extrapolated central difference instead (the `Dual` lane does not apply to units) and the result carries the composed unit.

## Examples

### Basic Examples

```ts
derivativeAt((x) => multiply(sin(x), x), 2); // => 0.0770037537313969
derivativeAt((x) => add(x, 1), 2); // => 1
```

### Properties and Relations

```ts
valueAndDerivativeAt((x) => multiply(x, x), 3); // => { value: 9, deriv: 6 }
```

## See Also

[`valueAndDerivativeAt`](../t-z/valueAndDerivativeAt.md) returns value and derivative together, [`gradientAt`](../g-n/gradientAt.md) differentiates `R^n -> R`, and [`scalarDerivative`](../p-s/scalarDerivative.md) is the symbolic form.
