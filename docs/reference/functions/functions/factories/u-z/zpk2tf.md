# zpk2tf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-04.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-04.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
zpk2tf(z: bigint[], p: bigint[], k?: bigint | number): ExactTransferFunction<bigint>
zpk2tf(z: (bigint | Fraction)[], p: (bigint | Fraction)[], k?: bigint | number | Fraction): import("@danielsimonjr/mathts-signal/int...
zpk2tf(z: (bigint | BigNumber)[], p: (bigint | BigNumber)[], k?: bigint | number | BigNumber): import("@danielsimonjr/mathts-signal/...
zpk2tf(z: ZPKValue[], p: ZPKValue[], k?: number): TransferFunction
zpk2tf(z: ZPKValue[] | PublicMatrix, p: ZPKValue[] | PublicMatrix, k?...
zpk2tf(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
zpk2tf(...args: unknown[]): unknown
```

**See Also:** [`concat`](../a-c/concat.md) · [`csAmd`](../a-c/csAmd.md) · [`csCounts`](../a-c/csCounts.md) · [`csSqr`](../a-c/csSqr.md) · [`csSymperm`](../a-c/csSymperm.md) · [`inv`](../i-l/inv.md) · [`isInteger`](../i-l/isInteger.md) · [`lsolve`](../i-l/lsolve.md)
<!-- END GENERATED -->

Transfer function `[b, a]` of a zero-pole-gain model.

## Details

- `zpk2tf(z, p, k?)` expands each root into a factor `(s − r)` and convolves them: the return is the two-row result with the numerator `b` and the denominator `a` as coefficient arrays, highest power first. `k` scales the numerator and defaults to `1`.
- Every root of an exact real type (`bigint`, `Fraction`, `BigNumber`) expands **in that type** with no float step, so the coefficients keep the roots' type; a numeric `Complex` pair takes the complex route.
- Verified: `zpk2tf([1, 2], [-1, -2], 1)` is the pair `[[1, -3, 2], [1, 3, 2]]`.

## Examples

### Basic Examples

```ts
zpk2tf([1, 2], [-1, -2], 1)[0].map((c) => c.re); // => [1,-3,2]
zpk2tf([1, 2], [-1, -2], 1)[1].map((c) => c.re); // => [1,3,2]
```

## See Also

[`freqz`](../d-h/freqz.md) evaluates the response of the transfer function this one builds.
