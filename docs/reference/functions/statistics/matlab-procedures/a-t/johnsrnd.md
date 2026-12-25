# johnsrnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-procedures/matrix-and-johnson-draws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-procedures/matrix-and-johnson-draws.ts)

**Surfaces:** functions export

**Usage**

```ts
johnsrnd(quantiles: readonly number[] | readonly (readonly number[])[], ...size: (number | readonly number[] | MatlabRandOptions)[]): JohnsonRandomResult
```

**See Also:** [`iwishrnd`](iwishrnd.md)
<!-- END GENERATED -->

Random numbers from a member of the Johnson system, picked by four quantiles.

## Details

- `johnsrnd(quantiles, ...size)` fits the member whose quantiles at the standard normal points -1.5, -0.5, 0.5 and 1.5 are the given values; a `[normalQuantiles, quantiles]` pair sets other symmetric points; `size` follows `rand` (a single `n` is n x n), and `seed` or `stream` selects the randomness.
- The result is `{ r, type, coefs }` with `type` 'SN', 'SL', 'SB' or 'SU' and the coefficients of the member.

## Examples

### Basic Examples

```ts
const j = johnsrnd([-1.5, -0.5, 0.5, 1.5], 5, { seed: 1 });
j.type; // => 'SN'
j.coefs; // => [0, 1, 0, 1]
```

## See Also

[`ppcc_plot`](../../correlation-measures/m-w/ppcc_plot.md) screens a sample against a transformation family; [`normrnd`](../../named-distributions/i-q/normrnd.md) draws plain normals.
