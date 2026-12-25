# gamma

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/api-bindings/bindings.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/api-bindings/bindings.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
gamma(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
gamma(...args: unknown[]): unknown
```

**See Also:** [`corr`](corr.md) · [`kldivergence`](kldivergence.md) · [`mad`](mad.md) · [`median`](median.md) · [`mode`](mode.md) · [`prod`](prod.md) · [`quantileSeq`](quantileSeq.md)
<!-- END GENERATED -->

Gamma function `Gamma(x)` of the mathjs factory surface.

## Details

- `gamma(x)` evaluates the gamma function; it is the same function object the functions package exports, bound here into the statistics factory scope together with `factorial` and `bernoulli`.

## Examples

### Basic Examples

```ts
gamma(2.5); // => 1.3293403881791372
gamma(5); // => 24
```

## See Also

[`gammaPDF`](gammaPDF.md) builds a density on it; [`factorial`](../../counting/b-s/factorial.md) is the integer lattice.
