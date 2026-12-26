# MaxLimit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/asymptotic-analysis/limit-bounds.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/asymptotic-analysis/limit-bounds.ts)

**Surfaces:** functions export

**Usage**

```ts
MaxLimit(expr: SymInput, variable: string, to: SymInput, options?: LimitBoundOptions): string
```

**See Also:** [`AsymptoticEqual`](../a-1/AsymptoticEqual.md) · [`AsymptoticEquivalent`](../a-1/AsymptoticEquivalent.md) · [`AsymptoticGreater`](../a-1/AsymptoticGreater.md) · [`AsymptoticGreaterEqual`](../a-1/AsymptoticGreaterEqual.md) · [`AsymptoticLess`](../a-1/AsymptoticLess.md) · [`AsymptoticLessEqual`](../a-1/AsymptoticLessEqual.md) · [`MinLimit`](MinLimit.md)
<!-- END GENERATED -->

The limit superior: the largest limit point of an expression.

## Details

- `MaxLimit(expr, variable, to, options?)` returns the largest limit point as an expression; `'Infinity'` and `'-Infinity'` are possible values.
- `to` may be a finite point, `'Infinity'` or `'-Infinity'`; `options.direction` is `'Reals'` (default: the answer must hold on each side), `'FromAbove'` or `'FromBelow'`.
- Throws a RangeError when no rule decides the limit points.

## Examples

### Basic Examples

```ts
MaxLimit('sin(x)^2 + 3', 'x', 'Infinity'); // => '4'
MaxLimit('abs(x)/x', 'x', 0); // => '1'
```

### Properties and Relations

```ts
MinLimit('sin(x)^2 + 3', 'x', 'Infinity'); // => '3'
MinLimit('abs(x)/x', 'x', 0); // => '-1'
```

## See Also

[`MinLimit`](../m/MinLimit.md) gives the smallest limit point, and [`Limit`](../j-l/Limit.md) gives the limit when it exists.
