# candgen

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/optimal-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/optimal-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
candgen(numFactors: number, model?: DoeModelSpec, opts?: CandGenOptions): CandGenResult
```

**See Also:** [`candexch`](candexch.md) · [`cordexch`](cordexch.md) · [`daugment`](daugment.md) · [`dcovary`](dcovary.md) · [`optimalDOE`](../f-q/optimalDOE.md) · [`rowexch`](../r-w/rowexch.md)
<!-- END GENERATED -->

Candidate point set and model matrix for optimal design (MATLAB `candgen`).

## Details

- `candgen(numFactors, model?, opts?)` builds the model columns ('linear' default, 'interaction', 'purequadratic', 'quadratic' or an explicit term-exponent matrix) over the `bounds` and `levels` grid; the result is `{ modelMatrix, candidates }`.

## Examples

### Basic Examples

```ts
const g = candgen(2, 'linear', { levels: [3, 3] });
g.candidates.length; // => 9
g.modelMatrix[0]; // => [1, -1, -1]
```

## See Also

{candexch@experimental-design} selects the D-optimal subset; {rowexch@experimental-design} chains the two.
