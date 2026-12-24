# delannoy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
delannoy(m: number, n: number): number
```

**See Also:** [`binomialMod`](../a-b/binomialMod.md) · [`compositionsGen`](compositionsGen.md) · [`eulerianNumber`](eulerianNumber.md) · [`grayCode`](../f-h/grayCode.md) · [`integerPartitionsGen`](../i-l/integerPartitionsGen.md) · [`lahNumber`](../i-l/lahNumber.md) · [`motzkin`](../m-o/motzkin.md) · [`narayana`](../m-o/narayana.md)
<!-- END GENERATED -->

Compute a Delannoy number counting monotone lattice paths.

## Details

- `delannoy(m, n)` is `Σ C(m,k) C(n,k) 2^k` over `k`, counting paths with steps east, north, and north-east.
- Both arguments must be non-negative safe integers.
- When `min(m, n) >= 405` the exact value exceeds the number range and `Infinity` is returned.

## Examples

### Basic Examples

```ts
delannoy(3, 3); // => 63
delannoy(2, 2); // => 13
```

### Scope

```ts
delannoy(0, 0); // => 1
delannoy(4, 2); // => 41
```

## See Also

`binomial` for the coefficients in the sum and [`motzkin`](../m-o/motzkin.md) for a related path count.
