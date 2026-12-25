# AsymptoticGreaterEqual

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/asymptotic-analysis/limit-bounds.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/asymptotic-analysis/limit-bounds.ts)

**Surfaces:** functions export

**Usage**

```ts
AsymptoticGreaterEqual(f: SymInput, g: SymInput, variable: string, to: SymInput = 'Infinity', options?: LimitBoundOptions): boolean
```

**See Also:** [`AsymptoticEqual`](AsymptoticEqual.md) · [`AsymptoticEquivalent`](AsymptoticEquivalent.md) · [`AsymptoticGreater`](AsymptoticGreater.md) · [`AsymptoticLess`](AsymptoticLess.md) · [`AsymptoticLessEqual`](AsymptoticLessEqual.md) · [`MaxLimit`](../m/MaxLimit.md) · [`MinLimit`](../m/MinLimit.md)
<!-- END GENERATED -->

True when f grows at least as fast as g, f = Ω(g).

## Details

- `AsymptoticGreaterEqual(f, g, variable, to?)` is true when `|f/g|` stays above a positive constant near the point; all sides of a finite point must qualify unless `options.direction` restricts them.
- Throws a RangeError when no rule decides the relation, or the second function is 0.

## Examples

### Basic Examples

```ts
AsymptoticGreaterEqual('x^2', '5*x^2 + x', 'x'); // => true
```

### See Also

[`AsymptoticGreater`](../a-1/AsymptoticGreater.md) is the strict version, and [`AsymptoticLessEqual`](../a-1/AsymptoticLessEqual.md) makes the symmetric claim about `g` and `f`.
