# zp2ss

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/zp2ss.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/zp2ss.ts)

**Surfaces:** functions export

**Usage**

```ts
zp2ss(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number): StateSpace
```

<!-- END GENERATED -->

Zeros, poles and gain to a state space.

## Details

- `zp2ss(z, p, k)` sorts the poles and zeros into conjugate pairs, builds balanced second-order blocks, and connects them in series; the result is `{ A, B, C, D }` (MATLAB `zp2ss`).

## Examples

### Basic Examples

```ts
zp2ss([], [-0.5], 1).A; // => [[-0.5]]
```

## See Also

[`sos2ss`](../s-1/sos2ss.md) converts the sections instead.
