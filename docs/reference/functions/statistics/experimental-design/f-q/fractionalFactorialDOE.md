# fractionalFactorialDOE

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/factorial-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/factorial-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
fractionalFactorialDOE(spec: number | string, numRunsOrOpts?: number | FractionalFactorialDOEOptions, opts?: FractionalFactorialDOEOptions): FractionalFactorialDOEResult
```

**See Also:** [`doeBlock`](../a-e/doeBlock.md) · [`ff2n`](ff2n.md) · [`foldover`](foldover.md) · [`fracfact`](fracfact.md) · [`fracfactgen`](fracfactgen.md) · [`fractalias`](fractalias.md) · [`fractfact`](fractfact.md) · [`fractionalFactorialTypes`](fractionalFactorialTypes.md)
<!-- END GENERATED -->

Structured 2-level fractional factorial DOE object.

## Details

- `fractionalFactorialDOE(spec, ...)` takes a type name of `fractionalFactorialTypes`, a generator string ('a b c abc') or `(numFactors, numRuns?, opts?)`; the result carries `design`, `generators`, `definingRelations`, `aliases`, `resolution`, `numRuns`, `numFactors` and `factorNames`.

## Examples

### Basic Examples

```ts
const r = fractionalFactorialDOE('2^(5-1)_V');
r.design.length; // => 16
```

## See Also

[`fracfact`](fracfact.md) is the matrix form; [`fractionalFactorialTypes`](fractionalFactorialTypes.md) lists the catalog.
