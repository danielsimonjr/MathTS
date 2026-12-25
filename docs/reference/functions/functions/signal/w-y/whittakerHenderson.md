# whittakerHenderson

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/whittaker-henderson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/whittaker-henderson.ts)

**Surfaces:** functions export

**Usage**

```ts
whittakerHenderson(signal: RealVec, opts: WhittakerHendersonOptions = {}): WhittakerHendersonResult
```

<!-- END GENERATED -->

Whittaker-Henderson smoothing.

## Details

- `whittakerHenderson(signal, lamb?, order?, weights?)` minimizes `Σ wᵢ (yᵢ - xᵢ)² + lamb Σ (Δ^order x)ᵢ²` and returns `{ x, lamb }`; a larger `lamb` smooths more.
- The default `lamb` is the REML estimate.

## Examples

### Basic Examples

```ts
whittakerHenderson([0, 1, 0, 1], 5).x.length; // => 4
```

## See Also

[`savgolFilter`](../s-1/savgolFilter.md) smooths with local polynomials instead.
