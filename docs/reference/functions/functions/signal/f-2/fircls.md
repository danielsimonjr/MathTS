# fircls

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/fir-design-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/fir-design-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
fircls(n: number, f: RealVec, amp: RealVec, up: RealVec, lo: RealVec): number[]
```

**See Also:** [`cfirpm`](../c-1/cfirpm.md) · [`fir1`](fir1.md) · [`fir2`](fir2.md) · [`fircls1`](fircls1.md) · [`firpm`](firpm.md) · [`firpmord`](firpmord.md) · [`firtype`](firtype.md) · [`firwin2`](firwin2.md)
<!-- END GENERATED -->

Constrained least-squares multiband FIR design.

## Details

- `fircls(n, f, amp, up, lo)` minimizes the squared integral error over the symmetric order-`n` filter (`n + 1` taps) subject to `lo[b] <= A(w) <= up[b]` in each band of `f`, by the Selesnik-Lang-Burrus active-set exchange (MATLAB `fircls`).
- `f` starts at 0 and ends at 1, and each band needs `lo[b] < up[b]`.

## Examples

### Basic Examples

```ts
fircls(20, [0, 0.5, 1], [0, 1], [0.2, 1.02], [-0.2, 0.98]).length; // => 21
```

## See Also

[`fircls1`](fircls1.md) is the one-band form.
