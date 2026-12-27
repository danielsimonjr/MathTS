# fracfactgen

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/factorial-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/factorial-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
fracfactgen(effects: number | string | readonly string[], k?: number, res?: number): string[]
```

**See Also:** [`doeBlock`](../a-e/doeBlock.md) · [`ff2n`](ff2n.md) · [`foldover`](foldover.md) · [`fracfact`](fracfact.md) · [`fractalias`](fractalias.md) · [`fractfact`](fractfact.md) · [`fractionalFactorialDOE`](fractionalFactorialDOE.md) · [`fractionalFactorialTypes`](fractionalFactorialTypes.md)
<!-- END GENERATED -->

Minimum-aberration generators for a 2-level fractional factorial design.

## Details

- `fracfactgen(effects, k?, res?)` takes the number of factors, a required-effects string (for example 'a b c d ab') or the terms as an array; `k` fixes the run count `2^k` and is chosen by the smallest estimable design otherwise, subject to the minimum resolution (default 3).

## Examples

### Basic Examples

```ts
fracfactgen(4); // => ['a', 'b', 'c', 'abc']
```

## See Also

[`fracfact`](fracfact.md) runs the generators; [`fractionalFactorialDOE`](fractionalFactorialDOE.md) labels the runs.
