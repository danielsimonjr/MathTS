# Limit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/limits/exact-limit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/limits/exact-limit.ts)

**Surfaces:** functions export

**Usage**

```ts
Limit(expr: string | number, variable: string, point: string | number, options: LimitOptions = {}): string
```

**See Also:** [`DiscreteLimit`](../d-1/DiscreteLimit.md) · [`DiscreteMaxLimit`](../d-1/DiscreteMaxLimit.md) · [`DiscreteMinLimit`](../d-1/DiscreteMinLimit.md)
<!-- END GENERATED -->

The exact limit of an expression.

## Details

- `Limit(expr, x, point, options?)` gives the exact limit as exact text; `'Infinity'` or `'-Infinity'` when the value is unbounded, and `'Indeterminate'` when the two sides differ or the expression oscillates.
- The method is exact series expansion, so `(1 + a/x)^x` gives `exp(a)`.
- `point` is a number, exact text such as `'pi/2'`, or `Infinity`/`-Infinity`; `options.direction` is `'both'` (default), `'left'` or `'right'`; `options.assumptions` carries facts about the parameters.
- Throws a RangeError when the method cannot decide, for example when the sign of a parameter matters and no assumption gives it.

## Examples

### Basic Examples

```ts
Limit('(1 + a/x)^x', 'x', Infinity); // => 'exp(a)'
Limit('a*x', 'x', Infinity, { assumptions: 'a < 0' }); // => '-Infinity'
Limit('abs(x)/x', 'x', 0, { direction: 'left' }); // => '-1'
```

## See Also

[`limit`](limit-2.md), [`DiscreteLimit`](../d-1/DiscreteLimit.md), [`MaxLimit`](../m/MaxLimit.md), [`MinLimit`](../m/MinLimit.md), [`AsymptoticEqual`](../a-1/AsymptoticEqual.md).
