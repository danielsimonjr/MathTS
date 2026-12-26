# AsymptoticEquivalent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/asymptotic-analysis/limit-bounds.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/asymptotic-analysis/limit-bounds.ts)

**Surfaces:** functions export

**Usage**

```ts
AsymptoticEquivalent(f: SymInput, g: SymInput, variable: string, to: SymInput = 'Infinity', options?: LimitBoundOptions): boolean
```

**See Also:** [`AsymptoticEqual`](AsymptoticEqual.md) · [`AsymptoticGreater`](AsymptoticGreater.md) · [`AsymptoticGreaterEqual`](AsymptoticGreaterEqual.md) · [`AsymptoticLess`](AsymptoticLess.md) · [`AsymptoticLessEqual`](AsymptoticLessEqual.md) · [`MaxLimit`](../m/MaxLimit.md) · [`MinLimit`](../m/MinLimit.md)
<!-- END GENERATED -->

True when f/g goes to 1 at a point, f ~ g.

## Details

- `AsymptoticEquivalent(f, g, variable, to?)` is true when `f/g` goes to 1 near the point; all sides of a finite point must give it unless `options.direction` restricts them.
- Throws a RangeError when no rule decides the relation, or the second function is 0.

## Examples

### Basic Examples

```ts
AsymptoticEquivalent('factorial(n)', 'sqrt(2*pi*n)*(n/e)^n', 'n'); // => true
AsymptoticEquivalent('sin(x)', 'x', 'x', 0); // => true
```

### Properties and Relations

```ts
AsymptoticEquivalent('2*x', 'x', 'x'); // => false
AsymptoticEqual('2*x', 'x', 'x'); // => true
```

## See Also

[`AsymptoticEqual`](../a-1/AsymptoticEqual.md) only requires the same order, and [`Limit`](../j-l/Limit.md) computes the limit of the quotient directly.
