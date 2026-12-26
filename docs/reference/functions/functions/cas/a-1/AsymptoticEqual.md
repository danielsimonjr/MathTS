# AsymptoticEqual

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/asymptotic-analysis/limit-bounds.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/asymptotic-analysis/limit-bounds.ts)

**Surfaces:** functions export

**Usage**

```ts
AsymptoticEqual(f: SymInput, g: SymInput, variable: string, to: SymInput = 'Infinity', options?: LimitBoundOptions): boolean
```

**See Also:** [`AsymptoticEquivalent`](AsymptoticEquivalent.md) · [`AsymptoticGreater`](AsymptoticGreater.md) · [`AsymptoticGreaterEqual`](AsymptoticGreaterEqual.md) · [`AsymptoticLess`](AsymptoticLess.md) · [`AsymptoticLessEqual`](AsymptoticLessEqual.md) · [`MaxLimit`](../m/MaxLimit.md) · [`MinLimit`](../m/MinLimit.md)
<!-- END GENERATED -->

True when two functions have the same order at a point, f = Θ(g).

## Details

- `AsymptoticEqual(f, g, variable, to?)` is true when `|f/g|` stays between two positive constants near the point `to` (`'Infinity'` by default).
- `to` may be a finite point; `options.direction` restricts the sides: `'Reals'` (default, the answer must hold on both sides), `'FromAbove'` or `'FromBelow'`.
- Throws a RangeError when no rule decides the relation, or the second function is 0.

## Examples

### Basic Examples

```ts
AsymptoticEqual('3*x^2 + x', 'x^2', 'x'); // => true
AsymptoticEqual('(2 + sin(x))*x', 'x', 'x'); // => true
```

### Properties and Relations

```ts
AsymptoticEqual('x^2', 'x^3', 'x'); // => false
```

## See Also

[`AsymptoticEquivalent`](../a-1/AsymptoticEquivalent.md) requires the quotient to go to 1, [`AsymptoticLessEqual`](../a-1/AsymptoticLessEqual.md) bounds `f` by `g`, and [`Limit`](../j-l/Limit.md) computes the limit of the quotient directly.
