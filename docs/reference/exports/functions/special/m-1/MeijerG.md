# MeijerG

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/meijer-fox.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/meijer-fox.ts)

**Surfaces:** functions export

**Usage**

```ts
MeijerG(aPair: MeijerGParamPair, bPair: MeijerGParamPair, z: number): number
MeijerG(an: readonly number[], ap: readonly number[], bm: readonly number[], bq: readonly number[], z: number): number
```

**See Also:** [`FoxH`](../f-g/FoxH.md) · [`meijerG`](meijerG-2.md)
<!-- END GENERATED -->

Alias for `meijerG` (Mathematica name).

## Details

- Same function and conventions as [\`meijerG\`](meijerG-2.md).

## Examples

### Basic Examples

```ts
MeijerG([[], []], [[0], []], 2); // => 0.1353352832366128
```

## See Also

[`meijerG`](meijerG-2.md).
