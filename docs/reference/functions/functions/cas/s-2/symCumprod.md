# symCumprod

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-cumulative.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-cumulative.ts)

**Surfaces:** functions export

**Usage**

```ts
symCumprod(a: CumulativeInput, dim?: 1 | 2, direction: CumulativeDirection = 'forward'): CumulativeResult
```

**See Also:** [`symCumsum`](symCumsum.md)
<!-- END GENERATED -->

The cumulative products of symbolic entries.

## Details

- `symCumprod(list)` returns the running products: one entry per element, exactly.

## Examples

### Basic Examples

```ts
symCumprod([1, 2, 3]); // => [1, 2, 6]
```

### See Also

`[symCumsum](symCumsum.md)`, `[symprod](../s-4/symprod.md)`, `[symbolicProd](../s-3/symbolicProd.md)`
