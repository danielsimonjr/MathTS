# pbvv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/parabolic-cylinder-sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/parabolic-cylinder-sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
pbvv(v: number, x: number): ValueAndSlope
```

**See Also:** [`pbdnSeq`](pbdnSeq.md) · [`pbdvSeq`](pbdvSeq.md) · [`pbvvSeq`](pbvvSeq.md) · [`pbwa`](pbwa.md)
<!-- END GENERATED -->

Parabolic cylinder function `V_v(x)` with its derivative.

## Details

- `scipy.special.pbvv(v, x)`: returns `[V_v(x), V'_v(x)]`, the solution of `y'' = (x^2/4 + a) y` with the recursion anchored at the known values at 0.

## Examples

### Basic Examples

```ts
pbvv(1, 0)[0]; // => -0.7978845608028653
pbvv(1, 0)[1]; // => 0
```

## See Also

[`pbvvSeq`](pbvvSeq.md), [`pbdvSeq`](pbdvSeq.md).
