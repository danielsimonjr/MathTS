# den

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/exact/fraction-parts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/exact/fraction-parts.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
den(args_0: boolean): bigint
den(args_0: BigNumber): bigint
den(args_0: Fraction): bigint
den(...args: unknown[]): unknown
```

**See Also:** [`num`](../n-2/num.md)
<!-- END GENERATED -->

Denominator of a `Fraction` as a bigint.

## Details

- `f` — `Fraction` input.

## Examples

### Basic Examples

```ts
den(new Fraction(22, 7)).valueOf(); // => 7n
```

## See Also

[[`num`](../n-2/num.md)](../n-2/num.md) gives the numerator.
