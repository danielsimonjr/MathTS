# symCumsum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-cumulative.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-cumulative.ts)

**Surfaces:** functions export

**Usage**

```ts
symCumsum(a: CumulativeInput, dim?: 1 | 2, direction: CumulativeDirection = 'forward'): CumulativeResult
```

**See Also:** [`symCumprod`](symCumprod.md)
<!-- END GENERATED -->

The cumulative sums of symbolic entries.

## Details

- `symCumsum(list)` returns the running sums: one entry per element, exactly.

## Examples

### Basic Examples

```ts
symCumsum([1, 2, 3]); // => [1, 3, 6]
```

### See Also

`[symCumprod](symCumprod.md)`, `[symsum](../s-4/symsum.md)`, `[symbolicSum](../s-3/symbolicSum.md)`
