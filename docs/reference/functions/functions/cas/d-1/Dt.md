# Dt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/variational-calculus/total-derivative.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/variational-calculus/total-derivative.ts)

**Surfaces:** functions export

**Usage**

```ts
Dt(f: SymInput, variable?: string | readonly [name: string, order: number], options: TotalDerivativeOptions = {}): string
```

**See Also:** [`functionalDerivative`](../f-3/functionalDerivative.md)
<!-- END GENERATED -->

The total derivative, where every symbol can depend on the variable.

## Details

- `Dt(f, variable?)` differentiates every symbol with respect to `variable`; `Dt(y, x)` in the result stands for `dy/dx` and `Dt(y, x, 2)` for the second derivative.
- `variable` is the name or `[name, order]`; without it the result is the total differential, with `Dt(x)` for `dx`. The order must be an integer from 0 to 50.
- `options.constants` names the symbols that count as constants (`Dt('a*x^2', 'x', { constants: ['a'] })` treats `a` as one).

## Examples

### Basic Examples

```ts
Dt('x^2 + y^2', 'x'); // => '2 * y * Dt(y, x) + 2 * x'
Dt('a*x^2', 'x', { constants: ['a'] }); // => '2 * a * x'
Dt('x*y'); // => 'y * Dt(x) + x * Dt(y)'
```

## See Also

[`D`](D.md), [`functionalDerivative`](../f-3/functionalDerivative.md), [`implicitDiff`](../i-1/implicitDiff.md).
