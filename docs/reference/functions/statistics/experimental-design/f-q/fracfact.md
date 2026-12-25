# fracfact

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/factorial-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/factorial-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
fracfact(generators: string | readonly string[]): number[][]
```

**See Also:** [`doeBlock`](../a-e/doeBlock.md) · [`ff2n`](ff2n.md) · [`foldover`](foldover.md) · [`fracfactgen`](fracfactgen.md) · [`fractalias`](fractalias.md) · [`fractfact`](fractfact.md) · [`fractionalFactorialDOE`](fractionalFactorialDOE.md) · [`fractionalFactorialTypes`](fractionalFactorialTypes.md)
<!-- END GENERATED -->

2-level fractional factorial design from a generator string (MATLAB `fracfact`).

## Details

- `fracfact('a b c abc')` generates the 8 x 4 Resolution IV half-fraction of 4 factors; the values are coded -1 and +1, and `k` is the number of basic terms.

## Examples

### Basic Examples

```ts
fracfact('a b c abc').length; // => 8
fracfact('a b c abc')[0]; // => [-1, -1, -1, -1]
```

## See Also

{fracfactgen@experimental-design} finds the generators; {fractalias@experimental-design} lists the confounding.
