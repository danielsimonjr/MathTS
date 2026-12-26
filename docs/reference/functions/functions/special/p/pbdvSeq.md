# pbdvSeq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/parabolic-cylinder-sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/parabolic-cylinder-sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
pbdvSeq(v: number, x: number): [number[], number[]]
```

**See Also:** [`pbdnSeq`](pbdnSeq.md) · [`pbvv`](pbvv.md) · [`pbvvSeq`](pbvvSeq.md) · [`pbwa`](pbwa.md)
<!-- END GENERATED -->

Parabolic cylinder functions `D_v` and derivatives over the orders `v0, v0+1, ..., v`.

## Details

- `scipy.special.pbdv_seq(v, x)` returns `[values, derivatives]`, each of length `|floor(v)| + 1`, starting at the fractional residue `v0`.

## Examples

### Basic Examples

```ts
pbdvSeq(1, 0)[0][0]; // => 0.9999999999999999
pbdvSeq(1, 0)[0][1]; // => 0
```

## See Also

[`pbdnSeq`](pbdnSeq.md), [`pbvvSeq`](pbvvSeq.md).
