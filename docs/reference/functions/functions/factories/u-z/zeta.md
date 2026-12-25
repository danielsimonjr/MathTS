# zeta

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-13.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-13.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
zeta(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
zeta(...args: unknown[]): unknown
```

**See Also:** [`column`](../a-c/column.md) · [`cross`](../a-c/cross.md) · [`csChol`](../a-c/csChol.md) · [`csLu`](../a-c/csLu.md) · [`csSpsolve`](../a-c/csSpsolve.md) · [`diff`](../d-h/diff.md) · [`freqz`](../d-h/freqz.md) · [`indexFn`](../i-l/indexFn.md)
<!-- END GENERATED -->

Riemann zeta function of a real value.

## Details

- `zeta(s)` evaluates the analytic continuation of the series `Σ 1/n^s`: at `s = 2` it is `π²/6`, at `s = 0` it is `-1/2`, and at the pole `s = 1` it returns `NaN`.
- The poles of the series at the negative odd integers read as the Bernoulli values, so `zeta(-1)` is the float of `-1/12`.

## Examples

### Basic Examples

```ts
zeta(2); // => 1.6449340668482526
zeta(0); // => -0.5
zeta(-1); // => -0.08333333333333463
zeta(1); // => NaN
```

## See Also

The Bernoulli numbers this function reads at the negative integers are the exact counting helpers of `functions/numbertheory`.
