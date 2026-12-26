# AsymptoticLess

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/asymptotic-analysis/limit-bounds.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/asymptotic-analysis/limit-bounds.ts)

**Surfaces:** functions export

**Usage**

```ts
AsymptoticLess(f: SymInput, g: SymInput, variable: string, to: SymInput = 'Infinity', options?: LimitBoundOptions): boolean
```

**See Also:** [`AsymptoticEqual`](AsymptoticEqual.md) · [`AsymptoticEquivalent`](AsymptoticEquivalent.md) · [`AsymptoticGreater`](AsymptoticGreater.md) · [`AsymptoticGreaterEqual`](AsymptoticGreaterEqual.md) · [`AsymptoticLessEqual`](AsymptoticLessEqual.md) · [`MaxLimit`](../m/MaxLimit.md) · [`MinLimit`](../m/MinLimit.md)
<!-- END GENERATED -->

True when f grows strictly slower than g at a point, f = o(g).

## Details

- `AsymptoticLess(f, g, variable, to?)` is true when `f/g` goes to 0 near the point.
- All sides of a finite point must qualify unless `options.direction` restricts them.
- Throws a RangeError when no rule decides the relation, or the second function is 0.

## Examples

### Basic Examples

```ts
AsymptoticLess('log(x)', 'x^0.01', 'x'); // => true
```

### Properties and Relations

```ts
AsymptoticLess('x', 'x^2', 'x'); // => true
AsymptoticLess('x^2', 'x', 'x'); // => false
```

## See Also

[`AsymptoticLessEqual`](../a-1/AsymptoticLessEqual.md) allows the same order, and [`AsymptoticGreater`](../a-1/AsymptoticGreater.md) makes the symmetric claim about `g` and `f`.
