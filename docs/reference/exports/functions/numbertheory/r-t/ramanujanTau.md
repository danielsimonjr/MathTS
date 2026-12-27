# ramanujanTau

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/ramanujan.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/ramanujan.ts)

**Surfaces:** functions export

**Usage**

```ts
ramanujanTau(n: number): number
ramanujanTau(n: bigint): bigint
ramanujanTau(n: number | bigint): number | bigint
```

**See Also:** [`ramanujanTauL`](ramanujanTauL.md) · [`ramanujanTauTheta`](ramanujanTauTheta.md) · [`ramanujanTauZ`](ramanujanTauZ.md)
<!-- END GENERATED -->

Compute an exact Ramanujan tau number.

## Details

- `ramanujanTau(n)` is the coefficient `tau(n)` of `q^n` in the modular discriminant, computed with Jacobi's identity and exact bigint polynomial squaring.
- The index runs from 1 to 10,000; a number input returns a number and a bigint input returns a bigint.
- The sequence is multiplicative: `tau(mn) = tau(m)tau(n)` for coprime `m` and `n`.

## Examples

### Basic Examples

```ts
ramanujanTau(1); // => 1
ramanujanTau(2); // => -24
```

### Scope

```ts
ramanujanTau(3); // => 252
ramanujanTau(4); // => -1472
```

### Properties and Relations

```ts
ramanujanTau(6) === ramanujanTau(2) * ramanujanTau(3); // => true
```

## See Also

[`ramanujanTauL`](ramanujanTauL.md) for the associated L-function and [`ramanujanTauTheta`](ramanujanTauTheta.md) and [`ramanujanTauZ`](ramanujanTauZ.md) for its critical-line functions.
