# equalScalar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/relational.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/relational.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
equalScalar(args_0: number, args_1: number): boolean
equalScalar(args_0: bigint, args_1: bigint): boolean
equalScalar(args_0: BigNumber, args_1: BigNumber): boolean
equalScalar(args_0: Complex, args_1: Complex): boolean
equalScalar(args_0: Fraction, args_1: Fraction): boolean
equalScalar(args_0: string, args_1: string): boolean
equalScalar(args_0: boolean, args_1: boolean): boolean
equalScalar(...args: unknown[]): boolean
```

**See Also:** [`compareNatural`](../c-3/compareNatural.md) · [`compareText`](../c-3/compareText.md) · [`compareUnits`](../c-3/compareUnits.md) · [`deepEqual`](../d-1/deepEqual.md) · [`equalText`](equalText.md) · [`unequal`](../u-v/unequal.md)
<!-- END GENERATED -->

Scalar equality of two values, over all numeric types.

## Details

- `a`, `b` — Two values; the typed dispatch matches numeric kinds.

## Examples

### Basic Examples

```ts
equalScalar(2, 2); // => true
```

## See Also

[[`unequal`](../u-v/unequal.md)](../u-v/unequal.md) is the negation, [`deepEqual`](../d-1/deepEqual.md) compares arrays.
