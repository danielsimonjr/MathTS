# AsymptoticGreater

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/asymptotic-analysis/limit-bounds.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/asymptotic-analysis/limit-bounds.ts)

**Surfaces:** functions export

**Usage**

```ts
AsymptoticGreater(f: SymInput, g: SymInput, variable: string, to: SymInput = 'Infinity', options?: LimitBoundOptions): boolean
```

**See Also:** [`AsymptoticEqual`](AsymptoticEqual.md) · [`AsymptoticEquivalent`](AsymptoticEquivalent.md) · [`AsymptoticGreaterEqual`](AsymptoticGreaterEqual.md) · [`AsymptoticLess`](AsymptoticLess.md) · [`AsymptoticLessEqual`](AsymptoticLessEqual.md) · [`MaxLimit`](../m/MaxLimit.md) · [`MinLimit`](../m/MinLimit.md)
<!-- END GENERATED -->

True when f grows strictly faster than g at a point, f = ω(g).

## Details

- `AsymptoticGreater(f, g, variable, to?)` is true when `g/f` goes to 0 near the point.
- All sides of a finite point must qualify unless `options.direction` restricts them.
- Throws a RangeError when no rule decides the relation, or the second function is 0.

## Examples

### Basic Examples

```ts
AsymptoticGreater('exp(x)', 'x^100', 'x'); // => true
```

### Properties and Relations

```ts
AsymptoticGreater('x^3', 'x^2', 'x'); // => true
AsymptoticGreater('x^2', 'x^2', 'x'); // => false
```

## See Also

[`AsymptoticGreaterEqual`](../a-1/AsymptoticGreaterEqual.md) allows the same order, and [`AsymptoticLess`](../a-1/AsymptoticLess.md) makes the symmetric claim about `g` and `f`.
