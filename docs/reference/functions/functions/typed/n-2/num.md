# num

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/exact/fraction-parts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/exact/fraction-parts.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
num(args_0: boolean): bigint
num(args_0: BigNumber): bigint
num(args_0: Fraction): bigint
num(...args: unknown[]): unknown
```

**See Also:** [`den`](../d-1/den.md)
<!-- END GENERATED -->

Numerator of a `Fraction` as a bigint.

## Details

- `f` — `Fraction` input (a [`num`](num.md)/[`den`](../d-1/den.md) pair also builds exact rationals in the CAS layer).

## Examples

### Basic Examples

```ts
num(new Fraction(22, 7)).valueOf(); // => 22n
```

## See Also

[[`den`](../d-1/den.md)](../d-1/den.md) gives the denominator.
