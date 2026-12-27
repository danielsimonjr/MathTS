# valueAndDerivativeAt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/grad-forward.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/grad-forward.ts)

**Surfaces:** functions export

**Usage**

```ts
valueAndDerivativeAt(fn: DualFn, x0: number): { value: number; deriv: number }
valueAndDerivativeAt(fn: (x: UnitInstance) => NumericOrUnit, x0: UnitInstance): UnitValueAndDerivative
valueAndDerivativeAt(fn: (x: number) => UnitInstance, x0: number): UnitValueAndDerivative
valueAndDerivativeAt(fn: (x: NumericOrUnit) => NumericOrUnit, x0: NumericOrUnit): { value: number; deriv: number } | UnitValueAndDerivative
valueAndDerivativeAt(fn: (x: never) => unknown, x0: NumericOrUnit): { value: number; deriv: number } | UnitValueAndDerivative
```

**See Also:** [`derivativeAt`](../a-f/derivativeAt.md) · [`gradientAt`](../g-n/gradientAt.md)
<!-- END GENERATED -->

Value and exact derivative of a typed function at a point together.

## Details

- Returns `{ value, deriv }` in one dual evaluation: no finite differences and no manual tape, as with [`derivativeAt`](../a-f/../a-f/derivativeAt.md).
- The function must return a `Dual` — write it with the typed arithmetic (`multiply`, `sin`, ...), which propagates the derivative lane.
- When the point or the function result carries a physical `Unit`, both `value` and `deriv` are `Unit` quantities and the derivative is computed by Ridders' extrapolated central difference; on plain numbers the computation is forward-mode AD.

## Examples

### Basic Examples

```ts
valueAndDerivativeAt((x) => multiply(x, x), 3); // => { value: 9, deriv: 6 }
valueAndDerivativeAt((x) => add(x, 1), 2).value; // => 3
```

### Properties and Relations

```ts
const both = valueAndDerivativeAt((x) => multiply(x, x), 3);
both.deriv === derivativeAt((x) => multiply(x, x), 3); // => true
```

### Applications

Find the position and instantaneous velocity of a particle following `s(t) = 3t²`.

```ts
valueAndDerivativeAt((t) => multiply(3, multiply(t, t)), 2); // => { value: 12, deriv: 12 }
```

## See Also

[`derivativeAt`](../a-f/../a-f/derivativeAt.md) returns only the derivative, and [`gradientAt`](../g-n/gradientAt.md) differentiates `R^n -> R`.
