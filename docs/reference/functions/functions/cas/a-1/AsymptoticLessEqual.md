# AsymptoticLessEqual

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/asymptotic-analysis/limit-bounds.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/asymptotic-analysis/limit-bounds.ts)

**Surfaces:** functions export

**Usage**

```ts
AsymptoticLessEqual(f: SymInput, g: SymInput, variable: string, to: SymInput = 'Infinity', options?: LimitBoundOptions): boolean
```

**See Also:** [`AsymptoticEqual`](AsymptoticEqual.md) · [`AsymptoticEquivalent`](AsymptoticEquivalent.md) · [`AsymptoticGreater`](AsymptoticGreater.md) · [`AsymptoticGreaterEqual`](AsymptoticGreaterEqual.md) · [`AsymptoticLess`](AsymptoticLess.md) · [`MaxLimit`](../m/MaxLimit.md) · [`MinLimit`](../m/MinLimit.md)
<!-- END GENERATED -->

True when f grows at most as fast as g, f = O(g).

## Details

- `AsymptoticLessEqual(f, g, variable, to?)` is true when `|f/g|` stays bounded near the point; all sides of a finite point must qualify unless `options.direction` restricts them.
- Throws a RangeError when no rule decides the relation, or the second function is 0.

## Examples

### Basic Examples

```ts
AsymptoticLessEqual('x*sin(x)', 'x', 'x'); // => true
```

### Properties and Relations

```ts
AsymptoticLessEqual('x^2*exp(x)', 'exp(x)', 'x'); // => false
AsymptoticGreaterEqual('x^2*exp(x)', 'exp(x)', 'x'); // => true
```

## See Also

[`AsymptoticLess`](../a-1/AsymptoticLess.md) is the strict version, and [`AsymptoticGreaterEqual`](../a-1/AsymptoticGreaterEqual.md) makes the symmetric claim about `g` and `f`.
