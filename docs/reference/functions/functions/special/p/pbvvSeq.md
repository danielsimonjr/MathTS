# pbvvSeq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/parabolic-cylinder-sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/parabolic-cylinder-sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
pbvvSeq(v: number, x: number): [number[], number[]]
```

**See Also:** [`pbdnSeq`](pbdnSeq.md) · [`pbdvSeq`](pbdvSeq.md) · [`pbvv`](pbvv.md) · [`pbwa`](pbwa.md)
<!-- END GENERATED -->

Parabolic cylinder functions `V_v` and derivatives over the consecutive orders.

## Details

- `scipy.special.pbvv_seq(v, x)` returns `[values, derivatives]` over the same order range as `pbdvSeq`.

## Examples

### Basic Examples

```ts
pbvvSeq(1, 0)[0][1]; // => -0.7978845608028653
```

## See Also

[`pbvv`](pbvv.md).
