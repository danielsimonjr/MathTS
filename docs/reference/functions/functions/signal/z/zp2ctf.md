# zp2ctf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/ctf.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/ctf.ts)

**Surfaces:** functions export

**Usage**

```ts
zp2ctf(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k: number | undefined, opts: Zp2CtfOptions & { separateGain: true }): ScaledCtfSections<number>
zp2ctf(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k?: number, opts?: Zp2CtfOptions): CtfSections
zp2ctf(z: readonly ComplexRootInput[], p: readonly ComplexRootInput[], k = 1, opts: Zp2CtfOptions = {}): CtfSections | ScaledCtfSections<number>
```

**See Also:** [`cascade`](../c-1/cascade.md) · [`ctf`](../c-2/ctf.md) · [`ctf2zp`](../c-2/ctf2zp.md) · [`ctffilt`](../c-3/ctffilt.md) · [`sos2ctf`](../s-1/sos2ctf.md)
<!-- END GENERATED -->

Zeros, poles and gain to a cascaded transfer function.

## Details

- `zp2ctf(z, p, k, opts?)` pairs the roots as `zpk2sos` does and returns the `B` and `A` rows of the sections, with `sectionOrder` grouping more than two orders and the gain spread evenly by default (MATLAB `zp2ctf`).

## Examples

### Basic Examples

```ts
zp2ctf([], [-0.5], 1).B; // => [[1, 0, 0]]
```

## See Also

[`ctf2zp`](../c-2/ctf2zp.md) factors it back.
