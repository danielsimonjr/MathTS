# prod

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/bindings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/bindings.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
prod(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
prod(...args: unknown[]): unknown
```

**See Also:** [`corr`](corr.md) · [`gamma`](gamma.md) · [`kldivergence`](kldivergence.md) · [`mad`](mad.md) · [`median`](median.md) · [`mode`](mode.md) · [`quantileSeq`](quantileSeq.md)
<!-- END GENERATED -->

Product of the entries of a sample, with axis options.

## Details

- `prod(a)` multiplies the entries of a flat sample or a matrix; options extend it with axis reductions, as the mathjs factory does.

## Examples

### Basic Examples

```ts
prod([1, 2, 3, 4]); // => 24
```

## See Also

{cumprod@api-bindings} accumulates it along an axis; [`factorial`](../../counting/b-s/factorial.md) is the 1..n case.
