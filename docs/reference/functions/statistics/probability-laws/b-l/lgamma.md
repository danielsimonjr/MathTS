# lgamma

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/probability-laws/error-beta-gamma.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/probability-laws/error-beta-gamma.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
lgamma(args_0: BigNumber): BigNumber
lgamma(args_0: Complex): Complex
lgamma(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
lgamma(args_0: Fraction): number
lgamma(args_0: bigint): number
lgamma(args_0: number): number
lgamma(...args: unknown[]): number | BigNumber | Complex | Float64Array<ArrayBufferLike>
```

**See Also:** [`beta`](beta.md) · [`digamma`](digamma.md)
<!-- END GENERATED -->

`ln |Gamma(x)|`, within one ulp of a number.

## Details

- The number row uses double-double arithmetic rounded once; a bigint is read exactly also beyond 2^53, a Fraction gives the number of its value, and a BigNumber the value at the collection precision. A pole (0, -1, ...) gives `Infinity`, as `gammaln` does.
- A Float64Array of at least `WASM_SPECIAL_THRESHOLD` values dispatches to the WASM tier.

## Examples

### Basic Examples

```ts
lgamma(2); // => 0
lgamma(0.5); // => 0.5723649429247001
```

## See Also

[`digamma`](digamma.md) differentiates it; [`gamma`](../../api-bindings/b-s/gamma.md) is the un-logged form.
