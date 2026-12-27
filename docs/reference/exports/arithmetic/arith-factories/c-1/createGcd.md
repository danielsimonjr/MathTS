# createGcd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-factories/integer/gcd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-factories/integer/gcd.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createGcd(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `gcd` typed function.

## Details

- `createGcd(scope)` builds the greatest-common-divisor function.
- Its dependencies are `typed`, `config`, `round`, `matrix`, `isZero`, `zeros`, `BigNumber`, `DenseMatrix`, and `concat`.
- The created function accepts two or more integers and maps over matrices element-wise.

## Examples

### Basic Examples

```ts
const gcd = createGcd({
  typed,
  config: config(),
  round,
  matrix,
  isZero,
  zeros,
  BigNumber,
  DenseMatrix,
  concat,
});
gcd(8, 12); // => 4
```

### Scope

```ts
const gcd = createGcd({
  typed,
  config: config(),
  round,
  matrix,
  isZero,
  zeros,
  BigNumber,
  DenseMatrix,
  concat,
});
gcd([8, -4], [12, 6]); // => [4, 2]
```

### Properties and Relations

```ts
const gcd = createGcd({
  typed,
  config: config(),
  round,
  matrix,
  isZero,
  zeros,
  BigNumber,
  DenseMatrix,
  concat,
});
gcd(25, 15, -10); // => 5
```

## See Also

[`gcd`](../../arith-dispatch/a-l/gcd.md), [`createLcm`](createLcm.md), and [`createXgcd`](../c-2/createXgcd.md).
