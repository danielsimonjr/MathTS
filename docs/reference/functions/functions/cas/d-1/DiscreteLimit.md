# DiscreteLimit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/limits/exact-limit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/limits/exact-limit.ts)

**Surfaces:** functions export

**Usage**

```ts
DiscreteLimit(expr: string | number, variable: string, options: DiscreteLimitOptions = {}): string
```

**See Also:** [`DiscreteMaxLimit`](DiscreteMaxLimit.md) · [`DiscreteMinLimit`](DiscreteMinLimit.md) · [`Limit`](../j-l/Limit.md)
<!-- END GENERATED -->

The limit of a sequence over the integers.

## Details

- `DiscreteLimit(expr, n, options?)` returns the exact limit of the sequence as the integer `n` tends to infinity: exact text, `'Infinity'`, `'-Infinity'`, or `'Indeterminate'` when the sequence has more than one limit point.
- The variable takes integer values only, so `sin(pi*n)` has the limit 0 and `(-1)^(2*n)` has the limit 1.
- `options` carries assumptions about the parameters.

## Examples

### Basic Examples

```ts
DiscreteLimit('(1 + 1/n)^n', 'n'); // => 'e'
DiscreteLimit('(-1)^n', 'n'); // => 'Indeterminate'
```

### Properties and Relations

```ts
DiscreteLimit('sin(pi*n)', 'n'); // => '0'
```

## See Also

[`Limit`](../j-l/Limit.md), [`DiscreteMaxLimit`](DiscreteMaxLimit.md), [`DiscreteMinLimit`](DiscreteMinLimit.md), `NLimit.
