# ctf2zp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/ctf.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/ctf.ts)

**Surfaces:** functions export

**Usage**

```ts
ctf2zp(sys: CtfInput): ZpkFilter
ctf2zp(B: CtfInput['B'], A: CtfInput['A'], g?: CtfScale): ZpkFilter
ctf2zp(first: CtfInput | CtfInput['B'], A?: CtfInput['A'], g?: CtfScale): ZpkFilter
```

**See Also:** [`cascade`](../c-1/cascade.md) · [`ctf`](ctf.md) · [`ctffilt`](../c-3/ctffilt.md) · [`sos2ctf`](../s-1/sos2ctf.md) · [`zp2ctf`](../z/zp2ctf.md)
<!-- END GENERATED -->

Zeros, poles and gain of a cascaded transfer function.

## Details

- `ctf2zp(B, A)` factors the section rows into `{ z, p, k }`, after cancelling the trailing-zero pairs that only put a root at the origin (MATLAB `ctf2zp`).

## Examples

### Basic Examples

```ts
ctf2zp({ B: [[1, 1]], A: [[1, 0.5]] }).k; // => 1
```

## See Also

[`zp2ctf`](../z/zp2ctf.md) is the inverse direction.
