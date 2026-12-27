# pbdnSeq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/parabolic-cylinder-sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/parabolic-cylinder-sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
pbdnSeq(n: number, z: number | Complex): [Complex[], Complex[]]
```

**See Also:** [`pbdvSeq`](pbdvSeq.md) · [`pbvv`](pbvv.md) · [`pbvvSeq`](pbvvSeq.md) · [`pbwa`](pbwa.md)
<!-- END GENERATED -->

Parabolic cylinder functions `D_k` of integer order with their derivatives.

## Details

- `scipy.special.pbdn_seq(n, z)` returns `[values, derivatives]` for `k = 0..n` (negative `n` runs `k = 0, -1, ...`). Complex `z` is supported; the recurrence direction depends on `Re z`.

## Examples

### Basic Examples

```ts
pbdnSeq(2, 1)[0].map((z) => z.re); // => [0.7788007830714049, 0.7788007830714049, 0]
```

## See Also

[`pbdvSeq`](pbdvSeq.md).
