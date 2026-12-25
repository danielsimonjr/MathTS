# DiscreteMinLimit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/limits/exact-limit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/limits/exact-limit.ts)

**Surfaces:** functions export

**Usage**

```ts
DiscreteMinLimit(expr: string | number, variable: string, options: DiscreteLimitOptions = {}): string
```

**See Also:** [`DiscreteLimit`](DiscreteLimit.md) · [`DiscreteMaxLimit`](DiscreteMaxLimit.md) · [`Limit`](../j-l/Limit.md)
<!-- END GENERATED -->

The limit inferior of a sequence over the integers.

## Details

- `DiscreteMinLimit(expr, n, options?)` returns the lower limit of the sequence as the integer `n` tends to infinity: exact text, `'Infinity'` or `'-Infinity'`.
- `options` carries assumptions about the parameters.

## Examples

### Basic Examples

```ts
DiscreteMinLimit('sin(n) + 1/n', 'n'); // => '-1'
```

## See Also

[`DiscreteMaxLimit`](DiscreteMaxLimit.md), [`DiscreteLimit`](DiscreteLimit.md), [`MinLimit`](../m/MinLimit.md).
