# DiscreteMaxLimit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/limits/exact-limit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/limits/exact-limit.ts)

**Surfaces:** functions export

**Usage**

```ts
DiscreteMaxLimit(expr: string | number, variable: string, options: DiscreteLimitOptions = {}): string
```

**See Also:** [`DiscreteLimit`](DiscreteLimit.md) · [`DiscreteMinLimit`](DiscreteMinLimit.md) · [`Limit`](../j-l/Limit.md)
<!-- END GENERATED -->

The limit superior of a sequence over the integers.

## Details

- `DiscreteMaxLimit(expr, n, options?)` returns the upper limit of the sequence as the integer `n` tends to infinity: exact text, `'Infinity'` or `'-Infinity'`.
- `options` carries assumptions about the parameters.

## Examples

### Basic Examples

```ts
DiscreteMaxLimit('(-1)^n*(1 + 1/n)', 'n'); // => '1'
```

## See Also

[`DiscreteMinLimit`](DiscreteMinLimit.md), [`DiscreteLimit`](DiscreteLimit.md), [`MaxLimit`](../m/MaxLimit.md).
