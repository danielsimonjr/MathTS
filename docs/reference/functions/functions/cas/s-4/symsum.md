# symsum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-sums/symbolic-sums.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-sums/symbolic-sums.ts)

**Surfaces:** functions export

**Usage**

```ts
symsum(expr: string, k: string, a?: SumBound, b?: SumBound): string
```

**See Also:** [`TruncateSum`](../t-z/TruncateSum.md) · [`symprod`](symprod.md)
<!-- END GENERATED -->

A closed-form sum (MATLAB name).

## Details

- `symsum(expr, k, a?, b?)` returns the text of the closed-form sum over the range; without bounds it runs over the symbolic index, `b` can be `Infinity`, and a sum that grows without bound gives `'Infinity'`.
- Throws NoClosedFormError when no rule applies, the sum oscillates, or a term is singular.

## Examples

### Basic Examples

```ts
symsum('k^2', 'k', 1, 'n'); // => 'n^3/3 + n^2/2 + n/6'
symsum('1/k^2', 'k', 1, Infinity); // => 'pi^2/6'
```

### See Also

`[symbolicSum](../s-3/symbolicSum.md)`, `[NSum](../n-o/NSum.md)`, `[symprod](symprod.md)`
