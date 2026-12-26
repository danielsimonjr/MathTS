# smirnovi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/smirnov-tukey-student.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/smirnov-tukey-student.ts)

**Surfaces:** functions export

**Usage**

```ts
smirnovi(n: number, p: number): number
smirnovi(n: number | Float64Array<ArrayBufferLike>, p: number | Float64Array<ArrayBufferLike>): Float64Array
smirnovi(n: BroadcastArg, p: BroadcastArg): number[]
```

**See Also:** [`smirnov`](smirnov.md) · [`stdtridf`](stdtridf.md) · [`tklmbda`](../t-v/tklmbda.md)
<!-- END GENERATED -->

Inverse of `smirnov` in the deviation.

## Details

- The `d` with `smirnov(n, d) = p` (`scipy.special.smirnovi`); `p` outside `[0, 1]` gives `NaN`.

## Examples

### Basic Examples

```ts
smirnovi(3, 0.1666666666666667); // => 0.5
```

## See Also

[`smirnov`](smirnov.md), [`kolmogi`](../k-1/kolmogi.md).
