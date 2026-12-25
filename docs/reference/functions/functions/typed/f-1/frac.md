# frac

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/frac.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/frac.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
frac(args_0: string): string
frac(args_0: number): number
frac(args_0: bigint): bigint
frac(args_0: BigNumber): BigNumber
frac(args_0: Fraction): Fraction
frac(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
frac(...args: unknown[]): unknown
```

<!-- END GENERATED -->

Signed fractional part `x - fix(x)` of a number, bigint, `Fraction`, `BigNumber`, string expression, or array.

## Details

- `x` — Number, bigint, `Fraction`, `BigNumber`, expression string, (nested) array, or Matrix.
- `frac(2.75)` is `0.75` and `frac(-2.75)` is `-0.75`: the part after truncation toward zero keeps the sign of `x`.
- Exact inputs stay exact: `frac('7/3')` returns the string `'1/3'`, and a `Fraction` input returns a `Fraction`.
- `frac('n')` returns `'0'` when `n` is assumed to be an integer.
- Returns `NaN` for `NaN` or infinite inputs.

## Examples

### Basic Examples

```ts
frac(2.75); // => 0.75
frac(-2.75); // => -0.75
frac('7/3'); // => '1/3'
frac(new Fraction(7, 3)).valueOf(); // => 0.3333333333333333
```

## See Also

[[`floor`](../../../arithmetic/arith-dispatch/a-l/floor.md)](../../../arithmetic/arith-dispatch/a-l/floor.md), [[`fix`](../../../arithmetic/arith-dispatch/a-l/fix.md)](../../../arithmetic/arith-dispatch/a-l/fix.md), and [[`round`](../../../arithmetic/arith-dispatch/m-s/round.md)](../../../arithmetic/arith-dispatch/m-s/round.md) are the neighbouring rounding operations.
